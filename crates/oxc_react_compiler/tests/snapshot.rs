//! Snapshot tests over the upstream React Compiler fixture corpus.
//!
//! Each input under `fixtures/` (copied from upstream
//! `babel-plugin-react-compiler/src/__tests__/fixtures/compiler`) is parsed,
//! analysed, and run through [`oxc_react_compiler::compile`]; the compiled output
//! plus diagnostics are compared with the adjacent `<name>.expect.md`.
//!
//! Per-fixture options come from the first-line `// @directive` pragmas, mirroring
//! the upstream `snap` runner: the base config is `compilationMode: all` /
//! `panicThreshold: all_errors`, then each recognised directive overrides a
//! `PluginOptions` or `EnvironmentConfig` field. Unmodelled directives are ignored,
//! as upstream ignores unknown keys.
//!
//! The snapshots are oxc's *own* golden output, so any change in compiler behaviour
//! surfaces as a diff. Run with `UPDATE_FIXTURES=1` to regenerate and review the diff.

use std::{
    collections::BTreeMap,
    env, fs, io,
    num::NonZeroUsize,
    path::{Path, PathBuf},
    sync::Mutex,
    thread,
};

use cow_utils::CowUtils;
use oxc_allocator::Allocator;
use oxc_codegen::Codegen;
use oxc_parser::Source;
use oxc_react_compiler::{CompileResult, CompilerOutputMode, compile, lint};
use oxc_semantic::SemanticBuilder;

mod common;

use common::parse_pragma;

#[test]
fn snapshots() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures");
    let update = env::var("UPDATE_FIXTURES").as_deref() == Ok("1");
    let filter = env::var("FIXTURE_FILTER").unwrap_or_default();
    let mut fixtures = BTreeMap::new();
    collect_fixtures(&root, &mut fixtures);
    fixtures.retain(|expectation, input| {
        let path = input.as_ref().unwrap_or(expectation).strip_prefix(&root).unwrap();
        path.to_string_lossy().cow_replace('\\', "/").contains(&filter)
    });
    let checked = fixtures.len();
    assert!(checked > 0, "No fixtures matched {filter:?}");

    let workers = env::var("FIXTURE_THREADS")
        .map(|s| {
            s.parse::<NonZeroUsize>().expect("FIXTURE_THREADS must be a positive integer").get()
        })
        .unwrap_or_else(|_| thread::available_parallelism().map_or(1, NonZeroUsize::get).min(8))
        .min(checked);
    let mut results = vec![Ok(String::new()); checked];
    // Each worker borrows one input and its own output slot. Release the lock
    // before compiling so slow fixtures don't hold up the other workers.
    let jobs = Mutex::new(fixtures.iter().zip(&mut results));
    thread::scope(|scope| {
        for _ in 0..workers {
            // Deep fixtures can overflow the default stack on s390x.
            thread::Builder::new()
                .stack_size(16 * 1024 * 1024)
                .spawn_scoped(scope, || {
                    loop {
                        let Some(((expectation, input), result)) = jobs.lock().unwrap().next()
                        else {
                            break;
                        };
                        *result = match input {
                            Some(input) => render_fixture(input),
                            None => {
                                Err(format!("{}: no corresponding input", expectation.display()))
                            }
                        };
                    }
                })
                .unwrap();
        }
    });

    // Validate every outcome before writing anything. Updating snapshots must
    // never bless an unexpected failure or a newly successful error fixture.
    let mut failures = 0;
    for error in results.iter().filter_map(|result| result.as_ref().err()) {
        eprintln!("{error}");
        failures += 1;
    }
    assert_eq!(failures, 0, "{failures} of {checked} fixtures failed validation");

    for (expectation, actual) in fixtures.keys().zip(results) {
        if !check_expectation(expectation, &actual.unwrap(), update) {
            failures += 1;
        }
    }
    assert_eq!(
        failures, 0,
        "{failures} of {checked} fixtures failed. Rerun with UPDATE_FIXTURES=1 and review the diff."
    );
}

fn check_expectation(path: &Path, actual: &str, update: bool) -> bool {
    let expected = match fs::read_to_string(path) {
        Ok(text) => Some(normalize_newlines(&text)),
        Err(err) if err.kind() == io::ErrorKind::NotFound => None,
        Err(err) => panic!("{}: {err}", path.display()),
    };
    if expected.as_deref() == Some(actual) {
        return true;
    }
    if update {
        fs::write(path, actual).unwrap_or_else(|err| panic!("{}: {err}", path.display()));
        return true;
    }
    if let Some(expected) = expected {
        let mut before = expected.split_inclusive('\n').peekable();
        let mut after = actual.split_inclusive('\n').peekable();
        let mut line = 1;
        while before.peek() == after.peek() {
            before.next();
            after.next();
            line += 1;
        }
        eprintln!(
            "{}:{line}\n- {:?}\n+ {:?}",
            path.display(),
            before.next().unwrap_or("<EOF>"),
            after.next().unwrap_or("<EOF>")
        );
    } else {
        eprintln!("Missing {}", path.display());
    }
    false
}

// Index by the full expectation path so identically named inputs in different
// directories stay independent. An expectation without an input remains None.
fn collect_fixtures(dir: &Path, fixtures: &mut BTreeMap<PathBuf, Option<PathBuf>>) {
    for entry in fs::read_dir(dir).unwrap() {
        let entry = entry.unwrap();
        let path = entry.path();
        let kind = entry.file_type().unwrap();
        if kind.is_dir() {
            collect_fixtures(&path, fixtures);
        } else if kind.is_file() {
            match path.extension().and_then(|ext| ext.to_str()) {
                Some("js" | "cjs" | "mjs" | "ts" | "cts" | "mts" | "jsx" | "tsx") => {
                    let input = fixtures.entry(path.with_extension("expect.md")).or_default();
                    assert!(input.is_none(), "{path:?} shares an expectation with {input:?}");
                    *input = Some(path);
                }
                Some("md") if entry.file_name().to_string_lossy().ends_with(".expect.md") => {
                    fixtures.entry(path).or_default();
                }
                _ => {}
            }
        }
    }
}

fn normalize_newlines(source: &str) -> String {
    source.cow_replace("\r\n", "\n").cow_replace('\r', "\n").into_owned()
}

/// Parse, analyse, compile, and render the compiled program + diagnostics, plus any
/// divergence between the read-only `lint` entry point and `compile`.
fn render_fixture(input: &Path) -> Result<String, String> {
    let source = normalize_newlines(&fs::read_to_string(input).unwrap());
    let source = source.as_str();
    let language = match input.extension().and_then(|ext| ext.to_str()) {
        Some("tsx") => "tsx",
        Some("jsx") => "jsx",
        Some("ts" | "cts" | "mts") => "typescript",
        _ => "javascript",
    };
    let (source_type, options) = parse_pragma(source);
    let lint_mode = CompilerOutputMode::from_opts(&options) == CompilerOutputMode::Lint;

    let allocator = Allocator::default();
    let parsed = Source::from_str(source, source_type, &allocator).parse();
    let mut program = parsed.program;

    let mut out = String::new();
    push_section(&mut out, "Input", language, source);

    // `compile` and `lint` both borrow a `Semantic` built from the pristine program;
    // scope the borrow so it ends before the output rewrites the program. `compile`
    // runs first on the untouched allocator so its output stays byte-identical to a
    // compile-only run; `lint` then re-runs the same pipeline read-only so we can
    // cross-check its diagnostics against `compile`'s below.
    let (output, diagnostics, fatal, lint_result) = {
        let semantic = SemanticBuilder::new().with_build_nodes(true).build(&program).semantic;
        let (output, diagnostics, fatal) =
            match compile(&program, &semantic, &allocator, options.clone()) {
                CompileResult::Success { output, diagnostics } => (output, diagnostics, false),
                CompileResult::Fatal { diagnostics } => (None, diagnostics, true),
            };
        let lint_result = lint(&program, &semantic, &allocator, options);
        (output, diagnostics, fatal, lint_result)
    };
    // Match upstream snap's isExpectError and runner-worker: only a failed
    // parse or fatal transform counts. Non-fatal and lint-only diagnostics
    // can accompany a successful transform.
    let name = input.file_name().unwrap().to_string_lossy();
    let expect_error = name.starts_with("error.") || name.starts_with("todo.error");
    let failed = !parsed.diagnostics.is_empty() || fatal;
    if expect_error && !failed {
        return Err(format!(
            "{}: expected an error but compilation succeeded. Remove the error prefix if intentional.",
            input.display()
        ));
    }
    if !expect_error && failed {
        return Err(format!(
            "{}: expected success but compilation failed. Use an error. prefix if intentional.\n{}{}",
            input.display(),
            diagnostics_body(parsed.diagnostics.as_slice()),
            diagnostics_body(diagnostics.as_slice())
        ));
    }

    let changed = output.is_some();
    if let Some(output) = output {
        output.transform(&mut program);
    }

    // Reprint unchanged and lint-mode programs too, but omit code on a hard
    // failure so a recovered AST isn't mistaken for a successful transform.
    let emit_code = changed || !failed || lint_mode;
    if emit_code {
        push_section(&mut out, "Code", language, &Codegen::new().build(&program).code);
    }
    if !parsed.diagnostics.is_empty() {
        push_section(
            &mut out,
            "Parse errors",
            "text",
            &diagnostics_body(parsed.diagnostics.as_slice()),
        );
    }
    let transform_body = diagnostics_body(diagnostics.as_slice());
    if !transform_body.is_empty() {
        push_section(
            &mut out,
            if fatal { "Error" } else { "Diagnostics" },
            "text",
            &transform_body,
        );
    }

    // Cross-check the read-only `lint` entry point against `compile`. Both funnel
    // through the same pipeline, so their diagnostics are identical for almost
    // every fixture. They diverge only where the pipeline gates a validation on lint
    // output mode: `@validateNoSetStateInEffects` / `@validateNoJSXInTryStatements` /
    // `@validateStaticComponents` / `@validateNoDerivedComputationsInEffectsExp` fixtures
    // gain lint-only findings, while `@enableEmitHookGuards` conversely errors only when
    // emitting. Surface any divergence in the snapshot so it stays reviewed rather than
    // drifting silently.
    // `lint` wraps each compiler diagnostic with its category for routing. Compare
    // only the wrapped diagnostic so lint and transform modes remain byte-identical.
    let lint_diagnostics = lint_result
        .diagnostics
        .iter()
        .map(|diagnostic| diagnostic.diagnostic.clone())
        .collect::<Vec<_>>();
    let lint_body = diagnostics_body(&lint_diagnostics);
    // A fatal compile may originate from codegen, which lint intentionally does not
    // run, and may replace diagnostics accumulated by earlier passes. A rewrite
    // bailout can preserve the source while lint continues to report errors;
    // under all_errors, those additional lint diagnostics can also be fatal.
    if !fatal && lint_body != transform_body {
        push_section(
            &mut out,
            "Lint-mode diagnostics (differ from transform)",
            "text",
            if lint_body.is_empty() { "(none)" } else { &lint_body },
        );
    }
    if !fatal && lint_result.fatal {
        assert_ne!(lint_body, transform_body, "fatality differs without additional diagnostics");
        out.push_str("\nLint mode is fatal.\n");
    }
    Ok(out)
}

/// Use a longer fence when a fixture itself contains Markdown fences.
fn push_section(out: &mut String, heading: &str, language: &str, body: &str) {
    let longest = body.split(|c| c != '`').map(str::len).max().unwrap_or(0);
    let fence = "`".repeat(3.max(longest + 1));
    if !out.is_empty() {
        out.push('\n');
    }
    out.push_str(&format!("## {heading}\n\n{fence}{language}\n{body}\n{fence}\n"));
}

/// Render diagnostics as one `{diag:?}` line each, or `""` when there are none.
fn diagnostics_body(diagnostics: &[impl std::fmt::Debug]) -> String {
    let mut body = String::new();
    for diagnostic in diagnostics {
        body.push_str(&format!("{diagnostic:?}\n"));
    }
    body
}
