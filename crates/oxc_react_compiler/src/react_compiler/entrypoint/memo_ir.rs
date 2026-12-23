//! Read-only JSON snapshot of the memoization decisions made for one function.
//!
//! Unlike the TS implementation, which hands every pass's IR to
//! `logger.debugLogIRs`, only the parts that explain why a reactive scope was
//! kept or pruned are recorded, at the passes that decide it. Property names
//! follow the TS HIR so tools written against `debugLogIRs` can read it.
//! Collecting a snapshot never mutates the IR.

use std::fmt::Write as _;

use oxc_span::Span;

use crate::react_compiler_hir::environment::Environment;
use crate::react_compiler_hir::reactive::{ReactiveStatement, ReactiveTerminal};
use crate::react_compiler_hir::{
    AliasingEffect, ArrayElement, ArrayPatternElement, HirFunction, IdentifierId, IdentifierName,
    Instruction, InstructionValue, JsxAttribute, JsxTag, LValue, ManualMemoDependencyRoot,
    ObjectPropertyKey, ObjectPropertyOrSpread, ParamPattern, Pattern, Place, PlaceOrSpread,
    ScopeId, SpreadPattern, Terminal,
};

/// Accumulates the snapshot of one function while its pipeline runs.
pub struct MemoIr {
    json: String,
    /// Byte offset of each line start, for Babel-compatible locations.
    line_starts: Vec<usize>,
}

impl MemoIr {
    pub fn new(source_text: &str) -> Self {
        let mut line_starts = vec![0];
        let mut chars = source_text.char_indices().peekable();
        while let Some((index, char)) = chars.next() {
            let crlf = char == '\r' && chars.peek().is_some_and(|&(_, next)| next == '\n');
            if matches!(char, '\n' | '\r' | '\u{2028}' | '\u{2029}') && !crlf {
                line_starts.push(index + char.len_utf8());
            }
        }
        Self { json: String::from("{"), line_starts }
    }

    pub fn finish(mut self) -> String {
        self.json.push('}');
        self.json
    }

    /// Scopes that still exist right before hook-containing scopes are flattened.
    pub fn scopes_before_hook_flattening(&mut self, func: &HirFunction<'_>) {
        self.key("scopesBeforeHookFlattening");
        self.json.push('[');
        for block in func.body.blocks.values() {
            if let Terminal::Scope { scope, .. } = &block.terminal {
                self.item();
                self.number(scope.index());
            }
        }
        self.json.push(']');
    }

    /// The whole function right after hook-containing scopes were flattened.
    pub fn after_hook_flattening(
        &mut self,
        func: &HirFunction<'_>,
        env: &Environment<'_>,
        source_text: &str,
    ) {
        let mut writer = Writer { ir: self, env, source_text };
        writer.ir.key("hir");
        writer.function(func);
    }

    /// Dependencies of the scopes that are still memoized.
    pub fn scope_dependencies(&mut self, func: &HirFunction<'_>, env: &Environment<'_>) {
        self.key("scopeDependencies");
        self.json.push('[');
        for block in func.body.blocks.values() {
            let Terminal::Scope { scope, .. } = &block.terminal else { continue };
            self.item();
            self.json.push('{');
            self.key("scope");
            self.number(scope.index());
            self.key("dependencies");
            self.json.push('[');
            for dependency in &env.scopes[*scope].dependencies {
                self.item();
                self.json.push('{');
                self.key("identifier");
                self.identifier(dependency.identifier, env);
                self.key("path");
                self.json.push('[');
                for entry in &dependency.path {
                    self.item();
                    self.json.push('{');
                    self.key("property");
                    self.string(&entry.property.to_string());
                    self.key("optional");
                    self.json.push_str(if entry.optional { "true" } else { "false" });
                    self.json.push('}');
                }
                self.json.push_str("]}");
            }
            self.json.push_str("]}");
        }
        self.json.push(']');
    }

    /// Number of values each pruned scope still provides to the final function.
    pub fn pruned_scopes(&mut self, body: &[ReactiveStatement<'_>], env: &Environment<'_>) {
        self.key("prunedScopes");
        self.json.push('[');
        self.pruned_scopes_in(body, env);
        self.json.push(']');
    }

    fn pruned_scopes_in(&mut self, body: &[ReactiveStatement<'_>], env: &Environment<'_>) {
        for statement in body {
            match statement {
                ReactiveStatement::Instruction(_) => {}
                ReactiveStatement::Scope(scope) => self.pruned_scopes_in(&scope.instructions, env),
                ReactiveStatement::PrunedScope(scope) => {
                    self.item();
                    self.json.push('{');
                    self.key("scope");
                    self.number(scope.scope.index());
                    self.key("declarations");
                    self.number(env.scopes[scope.scope].declarations.len());
                    self.json.push('}');
                    self.pruned_scopes_in(&scope.instructions, env);
                }
                ReactiveStatement::Terminal(statement) => match &statement.terminal {
                    ReactiveTerminal::Break { .. }
                    | ReactiveTerminal::Continue { .. }
                    | ReactiveTerminal::Return { .. }
                    | ReactiveTerminal::Throw { .. } => {}
                    ReactiveTerminal::DoWhile { loop_block, .. }
                    | ReactiveTerminal::While { loop_block, .. }
                    | ReactiveTerminal::For { loop_block, .. }
                    | ReactiveTerminal::ForOf { loop_block, .. }
                    | ReactiveTerminal::ForIn { loop_block, .. } => {
                        self.pruned_scopes_in(loop_block, env);
                    }
                    ReactiveTerminal::If { consequent, alternate, .. } => {
                        self.pruned_scopes_in(consequent, env);
                        if let Some(alternate) = alternate {
                            self.pruned_scopes_in(alternate, env);
                        }
                    }
                    ReactiveTerminal::Label { block, .. } => self.pruned_scopes_in(block, env),
                    ReactiveTerminal::Switch { cases, .. } => {
                        for block in cases.iter().filter_map(|case| case.block.as_ref()) {
                            self.pruned_scopes_in(block, env);
                        }
                    }
                    ReactiveTerminal::Try { block, handler, .. } => {
                        self.pruned_scopes_in(block, env);
                        self.pruned_scopes_in(handler, env);
                    }
                },
            }
        }
    }

    // --- JSON primitives ---

    /// Separate from the previous sibling, if there is one.
    fn item(&mut self) {
        if !self.json.ends_with(['{', '[', ':']) {
            self.json.push(',');
        }
    }

    fn key(&mut self, name: &str) {
        self.item();
        let _ = write!(self.json, "\"{name}\":");
    }

    fn number(&mut self, value: usize) {
        let _ = write!(self.json, "{value}");
    }

    fn string(&mut self, value: &str) {
        self.json.push('"');
        for char in value.chars() {
            match char {
                '"' => self.json.push_str("\\\""),
                '\\' => self.json.push_str("\\\\"),
                char if char < ' ' => {
                    let _ = write!(self.json, "\\u{:04x}", u32::from(char));
                }
                char => self.json.push(char),
            }
        }
        self.json.push('"');
    }

    fn identifier(&mut self, id: IdentifierId, env: &Environment<'_>) {
        let identifier = &env.identifiers[id];
        self.json.push('{');
        self.key("id");
        self.number(id.index());
        self.key("name");
        match &identifier.name {
            Some(name) => {
                self.json.push('{');
                self.key("kind");
                self.string(match name {
                    IdentifierName::Named(_) => "named",
                    IdentifierName::Promoted(_) => "promoted",
                });
                self.key("value");
                self.string(name.value());
                self.json.push('}');
            }
            None => self.json.push_str("null"),
        }
        self.key("scope");
        match identifier.scope {
            Some(scope) => {
                let _ = write!(self.json, "{{\"id\":{}}}", scope.index());
            }
            None => self.json.push_str("null"),
        }
        self.json.push('}');
    }
}

struct Writer<'w, 'e, 'a> {
    ir: &'w mut MemoIr,
    env: &'e Environment<'a>,
    source_text: &'e str,
}

impl Writer<'_, '_, '_> {
    /// Location in Babel's convention: 1-based line, 0-based UTF-16 column.
    fn loc(&mut self, span: Option<Span>) {
        self.ir.key("loc");
        let Some(span) = span else {
            self.ir.json.push_str("null");
            return;
        };
        let offset = span.start as usize;
        let line = self.ir.line_starts.partition_point(|&start| start <= offset);
        let column = self.source_text[self.ir.line_starts[line - 1]..offset].encode_utf16().count();
        let _ = write!(self.ir.json, "{{\"start\":{{\"line\":{line},\"column\":{column}}}}}");
    }

    fn function(&mut self, func: &HirFunction<'_>) {
        self.ir.json.push('{');
        self.ir.key("id");
        match func.id {
            Some(id) => self.ir.string(id.as_str()),
            None => self.ir.json.push_str("null"),
        }
        self.loc(func.span);
        self.ir.key("params");
        self.ir.json.push('[');
        for param in &func.params {
            self.ir.item();
            match param {
                ParamPattern::Place(place) => self.place(place),
                ParamPattern::Spread(spread) => self.spread(spread),
            }
        }
        self.ir.json.push(']');
        self.ir.key("blocks");
        self.ir.json.push('[');
        for block in func.body.blocks.values() {
            self.ir.item();
            self.ir.json.push('{');
            self.ir.key("id");
            self.ir.number(block.id.index());
            self.ir.key("phis");
            self.ir.json.push('[');
            for phi in &block.phis {
                self.ir.item();
                self.ir.json.push('{');
                self.ir.key("place");
                self.place(&phi.place);
                self.ir.key("operands");
                self.places(phi.operands.values());
                self.ir.json.push('}');
            }
            self.ir.json.push(']');
            self.ir.key("instructions");
            self.ir.json.push('[');
            for id in &block.instructions {
                self.ir.item();
                self.instruction(&func.instructions[id.index()]);
            }
            self.ir.json.push(']');
            self.ir.key("terminal");
            self.terminal(&block.terminal);
            self.ir.json.push('}');
        }
        self.ir.json.push_str("]}");
    }

    fn terminal(&mut self, terminal: &Terminal<'_>) {
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string(match terminal {
            Terminal::Unreachable { .. } => "unreachable",
            Terminal::Throw { .. } => "throw",
            Terminal::Return { .. } => "return",
            Terminal::Goto { .. } => "goto",
            Terminal::If { .. } => "if",
            Terminal::Branch { .. } => "branch",
            Terminal::Switch { .. } => "switch",
            Terminal::DoWhile { .. } => "do-while",
            Terminal::While { .. } => "while",
            Terminal::For { .. } => "for",
            Terminal::ForOf { .. } => "for-of",
            Terminal::ForIn { .. } => "for-in",
            Terminal::Logical { .. } => "logical",
            Terminal::Ternary { .. } => "ternary",
            Terminal::Optional { .. } => "optional",
            Terminal::Label { .. } => "label",
            Terminal::Sequence { .. } => "sequence",
            Terminal::MaybeThrow { .. } => "maybe-throw",
            Terminal::Try { .. } => "try",
            Terminal::Scope { .. } => "scope",
            Terminal::PrunedScope { .. } => "pruned-scope",
        });
        self.ir.key("id");
        self.ir.number(terminal.evaluation_order().index());
        if let Terminal::Scope { scope, .. } | Terminal::PrunedScope { scope, .. } = terminal {
            self.ir.key("scope");
            self.scope(*scope);
        }
        self.ir.json.push('}');
    }

    fn scope(&mut self, id: ScopeId) {
        let scope = &self.env.scopes[id];
        self.ir.json.push('{');
        self.ir.key("id");
        self.ir.number(id.index());
        self.ir.key("range");
        let _ = write!(
            self.ir.json,
            "{{\"start\":{},\"end\":{}}}",
            scope.range.start.index(),
            scope.range.end.index()
        );
        self.loc(scope.span);
        self.ir.json.push('}');
    }

    fn instruction(&mut self, instruction: &Instruction<'_>) {
        self.ir.json.push('{');
        self.ir.key("id");
        self.ir.number(instruction.id.index());
        self.loc(instruction.span);
        self.ir.key("lvalue");
        self.place(&instruction.lvalue);
        self.ir.key("value");
        self.value(&instruction.value);
        self.ir.key("effects");
        match &instruction.effects {
            Some(effects) => {
                self.ir.json.push('[');
                for effect in effects {
                    self.effect(effect);
                }
                self.ir.json.push(']');
            }
            None => self.ir.json.push_str("null"),
        }
        self.ir.json.push('}');
    }

    /// Only mutations and data flow decide how far a scope extends.
    fn effect(&mut self, effect: &AliasingEffect<'_>) {
        let (kind, value, flow) = match effect {
            AliasingEffect::Mutate { value, .. } => ("Mutate", Some(value), None),
            AliasingEffect::MutateConditionally { value } => {
                ("MutateConditionally", Some(value), None)
            }
            AliasingEffect::MutateTransitive { value } => ("MutateTransitive", Some(value), None),
            AliasingEffect::MutateTransitiveConditionally { value } => {
                ("MutateTransitiveConditionally", Some(value), None)
            }
            AliasingEffect::Capture { from, into } => ("Capture", None, Some((from, into))),
            AliasingEffect::Alias { from, into } => ("Alias", None, Some((from, into))),
            AliasingEffect::MaybeAlias { from, into } => ("MaybeAlias", None, Some((from, into))),
            AliasingEffect::Assign { from, into } => ("Assign", None, Some((from, into))),
            AliasingEffect::CreateFrom { from, into } => ("CreateFrom", None, Some((from, into))),
            _ => return,
        };
        self.ir.item();
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string(kind);
        if let Some(value) = value {
            self.ir.key("value");
            self.place(value);
        }
        if let Some((from, into)) = flow {
            self.ir.key("from");
            self.place(from);
            self.ir.key("into");
            self.place(into);
        }
        self.ir.json.push('}');
    }

    fn place(&mut self, place: &Place) {
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string("Identifier");
        self.ir.key("identifier");
        self.ir.identifier(place.identifier, self.env);
        self.ir.key("effect");
        self.ir.string(&place.effect.to_string());
        self.ir.json.push('}');
    }

    fn spread(&mut self, spread: &SpreadPattern) {
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string("Spread");
        self.ir.key("place");
        self.place(&spread.place);
        self.ir.json.push('}');
    }

    fn places<'p>(&mut self, places: impl IntoIterator<Item = &'p Place>) {
        self.ir.json.push('[');
        for place in places {
            self.ir.item();
            self.place(place);
        }
        self.ir.json.push(']');
    }

    fn named_place(&mut self, name: &str, place: &Place) {
        self.ir.key(name);
        self.place(place);
    }

    fn args(&mut self, args: &[PlaceOrSpread]) {
        self.ir.key("args");
        self.ir.json.push('[');
        for arg in args {
            self.ir.item();
            match arg {
                PlaceOrSpread::Place(place) => self.place(place),
                PlaceOrSpread::Spread(spread) => self.spread(spread),
            }
        }
        self.ir.json.push(']');
    }

    fn lvalue(&mut self, lvalue: &LValue) {
        self.ir.key("lvalue");
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string(&format!("{:?}", lvalue.kind));
        self.named_place("place", &lvalue.place);
        self.ir.json.push('}');
    }

    /// Object pattern and object expression properties share this shape.
    fn properties(&mut self, properties: &[ObjectPropertyOrSpread<'_>]) {
        self.ir.key("properties");
        self.ir.json.push('[');
        for property in properties {
            self.ir.item();
            match property {
                ObjectPropertyOrSpread::Property(property) => {
                    self.ir.json.push('{');
                    self.ir.key("kind");
                    self.ir.string("ObjectProperty");
                    if let ObjectPropertyKey::Computed { name, .. } = &property.key {
                        self.named_place("key", name);
                    }
                    self.named_place("place", &property.place);
                    self.ir.json.push('}');
                }
                ObjectPropertyOrSpread::Spread(spread) => self.spread(spread),
            }
        }
        self.ir.json.push(']');
    }

    /// Values the snapshot has no specific shape for list what they read in `operands`.
    fn operands(&mut self, places: &[&Place]) {
        self.ir.key("operands");
        self.places(places.iter().copied());
    }

    fn value(&mut self, value: &InstructionValue<'_>) {
        self.ir.json.push('{');
        self.ir.key("kind");
        self.ir.string(value_kind(value));
        match value {
            InstructionValue::LoadLocal { place, .. }
            | InstructionValue::LoadContext { place, .. } => self.named_place("place", place),
            InstructionValue::DeclareLocal { lvalue, .. }
            | InstructionValue::DeclareContext { lvalue, .. } => self.lvalue(lvalue),
            InstructionValue::StoreLocal { lvalue, value, .. }
            | InstructionValue::StoreContext { lvalue, value, .. } => {
                self.lvalue(lvalue);
                self.named_place("value", value);
            }
            InstructionValue::Destructure { lvalue, value, .. } => {
                self.ir.key("lvalue");
                self.ir.json.push('{');
                self.ir.key("kind");
                self.ir.string(&format!("{:?}", lvalue.kind));
                self.ir.key("pattern");
                self.ir.json.push('{');
                self.ir.key("kind");
                match &lvalue.pattern {
                    Pattern::Array(pattern) => {
                        self.ir.string("ArrayPattern");
                        self.ir.key("items");
                        self.ir.json.push('[');
                        for item in &pattern.items {
                            match item {
                                ArrayPatternElement::Place(place) => {
                                    self.ir.item();
                                    self.place(place);
                                }
                                ArrayPatternElement::Spread(spread) => {
                                    self.ir.item();
                                    self.spread(spread);
                                }
                                ArrayPatternElement::Hole => {}
                            }
                        }
                        self.ir.json.push(']');
                    }
                    Pattern::Object(pattern) => {
                        self.ir.string("ObjectPattern");
                        self.properties(&pattern.properties);
                    }
                }
                self.ir.json.push_str("}}");
                self.named_place("value", value);
            }
            InstructionValue::NewExpression { callee, args, .. }
            | InstructionValue::CallExpression { callee, args, .. } => {
                self.named_place("callee", callee);
                self.args(args);
            }
            InstructionValue::MethodCall { receiver, property, args, .. } => {
                self.named_place("receiver", receiver);
                self.named_place("property", property);
                self.args(args);
            }
            InstructionValue::PropertyLoad { object, property, .. } => {
                self.named_place("object", object);
                self.ir.key("property");
                self.ir.string(&property.to_string());
            }
            InstructionValue::LoadGlobal { binding, .. } => {
                self.ir.key("binding");
                self.ir.json.push('{');
                self.ir.key("name");
                self.ir.string(binding.name().as_str());
                self.ir.json.push('}');
            }
            InstructionValue::FunctionExpression { lowered_func, .. }
            | InstructionValue::ObjectMethod { lowered_func, .. } => {
                self.ir.key("loweredFunc");
                self.ir.json.push_str("{\"func\":{\"context\":");
                self.places(&self.env.functions[lowered_func.func].context);
                self.ir.json.push_str("}}");
            }
            InstructionValue::JsxExpression { tag, props, children, .. } => {
                let tag = match tag {
                    JsxTag::Place(place) => Some(place),
                    JsxTag::Builtin(_) => None,
                };
                let props = props.iter().map(|prop| match prop {
                    JsxAttribute::SpreadAttribute { argument, .. } => argument,
                    JsxAttribute::Attribute { place, .. } => place,
                });
                self.ir.key("operands");
                self.places(tag.into_iter().chain(props).chain(children.iter().flatten()));
            }
            InstructionValue::JsxFragment { children, .. } => {
                self.ir.key("operands");
                self.places(children);
            }
            InstructionValue::ObjectExpression { properties, .. } => self.properties(properties),
            InstructionValue::ArrayExpression { elements, .. } => {
                self.ir.key("operands");
                self.places(elements.iter().filter_map(|element| match element {
                    ArrayElement::Place(place) => Some(place),
                    ArrayElement::Spread(spread) => Some(&spread.place),
                    ArrayElement::Hole => None,
                }));
            }
            InstructionValue::TaggedTemplateExpression { tag, subexprs, .. } => {
                self.ir.key("operands");
                self.places(std::iter::once(tag).chain(subexprs));
            }
            InstructionValue::TemplateLiteral { subexprs, .. } => {
                self.ir.key("operands");
                self.places(subexprs);
            }
            InstructionValue::StartMemoize { deps, .. } => {
                self.ir.key("operands");
                self.places(deps.iter().flatten().filter_map(|dep| match &dep.root {
                    ManualMemoDependencyRoot::NamedLocal { value, .. } => Some(value),
                    ManualMemoDependencyRoot::Global { .. } => None,
                }));
            }
            InstructionValue::BinaryExpression { left, right, .. } => self.operands(&[left, right]),
            InstructionValue::UnaryExpression { value, .. }
            | InstructionValue::TypeCastExpression { value, .. }
            | InstructionValue::StoreGlobal { value, .. }
            | InstructionValue::Await { value, .. }
            | InstructionValue::NextPropertyOf { value, .. }
            | InstructionValue::FinishMemoize { decl: value, .. } => self.operands(&[value]),
            InstructionValue::PropertyStore { object, value, .. } => {
                self.operands(&[object, value]);
            }
            InstructionValue::PropertyDelete { object, .. } => self.operands(&[object]),
            InstructionValue::ComputedStore { object, property, value, .. } => {
                self.operands(&[object, property, value]);
            }
            InstructionValue::ComputedLoad { object, property, .. }
            | InstructionValue::ComputedDelete { object, property, .. } => {
                self.operands(&[object, property]);
            }
            InstructionValue::GetIterator { collection, .. } => self.operands(&[collection]),
            InstructionValue::IteratorNext { iterator, collection, .. } => {
                self.operands(&[iterator, collection]);
            }
            InstructionValue::PrefixUpdateLocal { lvalue, value, .. }
            | InstructionValue::PrefixUpdateContext { lvalue, value, .. }
            | InstructionValue::PostfixUpdateLocal { lvalue, value, .. }
            | InstructionValue::PostfixUpdateContext { lvalue, value, .. } => {
                self.operands(&[lvalue, value]);
            }
            InstructionValue::Primitive { .. }
            | InstructionValue::JSXText { .. }
            | InstructionValue::RegExpLiteral { .. }
            | InstructionValue::MetaProperty { .. }
            | InstructionValue::Debugger { .. }
            | InstructionValue::TSEnumDeclaration { .. } => {}
        }
        self.ir.json.push('}');
    }
}

fn value_kind(value: &InstructionValue<'_>) -> &'static str {
    match value {
        InstructionValue::LoadLocal { .. } => "LoadLocal",
        InstructionValue::LoadContext { .. } => "LoadContext",
        InstructionValue::DeclareLocal { .. } => "DeclareLocal",
        InstructionValue::DeclareContext { .. } => "DeclareContext",
        InstructionValue::StoreLocal { .. } => "StoreLocal",
        InstructionValue::StoreContext { .. } => "StoreContext",
        InstructionValue::Destructure { .. } => "Destructure",
        InstructionValue::Primitive { .. } => "Primitive",
        InstructionValue::JSXText { .. } => "JSXText",
        InstructionValue::BinaryExpression { .. } => "BinaryExpression",
        InstructionValue::NewExpression { .. } => "NewExpression",
        InstructionValue::CallExpression { .. } => "CallExpression",
        InstructionValue::MethodCall { .. } => "MethodCall",
        InstructionValue::UnaryExpression { .. } => "UnaryExpression",
        InstructionValue::TypeCastExpression { .. } => "TypeCastExpression",
        InstructionValue::JsxExpression { .. } => "JsxExpression",
        InstructionValue::ObjectExpression { .. } => "ObjectExpression",
        InstructionValue::ObjectMethod { .. } => "ObjectMethod",
        InstructionValue::ArrayExpression { .. } => "ArrayExpression",
        InstructionValue::JsxFragment { .. } => "JsxFragment",
        InstructionValue::RegExpLiteral { .. } => "RegExpLiteral",
        InstructionValue::MetaProperty { .. } => "MetaProperty",
        InstructionValue::PropertyStore { .. } => "PropertyStore",
        InstructionValue::PropertyLoad { .. } => "PropertyLoad",
        InstructionValue::PropertyDelete { .. } => "PropertyDelete",
        InstructionValue::ComputedStore { .. } => "ComputedStore",
        InstructionValue::ComputedLoad { .. } => "ComputedLoad",
        InstructionValue::ComputedDelete { .. } => "ComputedDelete",
        InstructionValue::LoadGlobal { .. } => "LoadGlobal",
        InstructionValue::StoreGlobal { .. } => "StoreGlobal",
        InstructionValue::FunctionExpression { .. } => "FunctionExpression",
        InstructionValue::TaggedTemplateExpression { .. } => "TaggedTemplateExpression",
        InstructionValue::TemplateLiteral { .. } => "TemplateLiteral",
        InstructionValue::Await { .. } => "Await",
        InstructionValue::GetIterator { .. } => "GetIterator",
        InstructionValue::IteratorNext { .. } => "IteratorNext",
        InstructionValue::NextPropertyOf { .. } => "NextPropertyOf",
        InstructionValue::PrefixUpdateLocal { .. } => "PrefixUpdate",
        InstructionValue::PrefixUpdateContext { .. } => "PrefixUpdateContext",
        InstructionValue::PostfixUpdateLocal { .. } => "PostfixUpdate",
        InstructionValue::PostfixUpdateContext { .. } => "PostfixUpdateContext",
        InstructionValue::Debugger { .. } => "Debugger",
        InstructionValue::TSEnumDeclaration { .. } => "UnsupportedNode",
        InstructionValue::StartMemoize { .. } => "StartMemoize",
        InstructionValue::FinishMemoize { .. } => "FinishMemoize",
    }
}
