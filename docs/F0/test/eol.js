import { describe, expect, mock, test } from "bun:test";
import { Eol, EolState, inspect, EolHandle, EolDiffHandle, EolMixHandle } from "../src/eol.js";
test('defined', () => {
    expect(Eol).toBeDefined();
    expect(EolState).toBeDefined();
    expect(inspect).toBeDefined();
    expect(Eol.inspect).toBeDefined();
});
describe('inspect(s)', () => {
    test('()', () => expect(()=>inspect()).toThrow(new TypeError('sはString値であるべきです。')));
    test('(undefined)', () => expect(()=>inspect(undefined)).toThrow(new TypeError('sはString値であるべきです。')));
    test('(null)', () => expect(()=>inspect(null)).toThrow(new TypeError('sはString値であるべきです。')));
    test(`empty ('')`, () => {
        const state = inspect('');
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('empty');
        expect(state.isNone).toBe(true);
        expect(state.isEmpty).toBe(true);
        expect(state.isBlank).toBe(false);
        expect(state.isHas).toBe(false);
        expect(state.isLine).toBe(false);
        expect(state.isText).toBe(false);
        expect(state.isMix).toBe(false);
        expect(state.isUnify).toBe(false);
        expect(state.isUnix).toBe(false);
        expect(state.isWin).toBe(false);
    });
    test.each([' ', '\n', ' \n '].map(x=>[x]))('blank (%p)', v=>{
        const state = inspect(v);
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('blank');
        expect(state.isNone).toBe(true);
        expect(state.isEmpty).toBe(false);
        expect(state.isBlank).toBe(true);
        expect(state.isHas).toBe(false);
        expect(state.isLine).toBe(false);
        expect(state.isText).toBe(false);
        expect(state.isMix).toBe(false);
        expect(state.isUnify).toBe(false);
        expect(state.isUnix).toBe(false);
        expect(state.isWin).toBe(false);
    });
    test.each(['a', 'b ', ' c', 'D\r'].map(x=>[x]))('line (%p)', v=>{
        const state = inspect(v);
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('line');
        expect(state.isNone).toBe(false);
        expect(state.isEmpty).toBe(false);
        expect(state.isBlank).toBe(false);
        expect(state.isHas).toBe(true);
        expect(state.isLine).toBe(true);
        expect(state.isText).toBe(false);
        expect(state.isMix).toBe(false);
        expect(state.isUnify).toBe(false);
        expect(state.isUnix).toBe(false);
        expect(state.isWin).toBe(false);
    });
    test.each(['A\nB\r\n', 'A\nB\r\nC\n', 'A\nB\r\nC\rD'].map(x=>[x]))('mix (%p)', v=>{
        const state = inspect(v);
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('text.mix');
        expect(state.isNone).toBe(false);
        expect(state.isEmpty).toBe(false);
        expect(state.isBlank).toBe(false);
        expect(state.isHas).toBe(true);
        expect(state.isLine).toBe(false);
        expect(state.isText).toBe(true);
        expect(state.isMix).toBe(true);
        expect(state.isUnify).toBe(false);
        expect(state.isUnix).toBe(false);
        expect(state.isWin).toBe(false);
    });
    test.each(['A\nB', 'A\n\nB', 'A\nB\nC', '\nA\nB\nC\n'].map(x=>[x]))('unify.unix (%p)', v=>{
        const state = inspect(v);
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('text.unify.unix');
        expect(state.isNone).toBe(false);
        expect(state.isEmpty).toBe(false);
        expect(state.isBlank).toBe(false);
        expect(state.isHas).toBe(true);
        expect(state.isLine).toBe(false);
        expect(state.isText).toBe(true);
        expect(state.isMix).toBe(false);
        expect(state.isUnify).toBe(true);
        expect(state.isUnix).toBe(true);
        expect(state.isWin).toBe(false);
    });
    test.each(['A\r\nB', 'A\r\n\r\nB', 'A\r\nB\r\nC', '\r\nA\r\nB\r\nC\r\n'].map(x=>[x]))('unify.win (%p)', v=>{
        const state = inspect(v);
        expect(state).toBeInstanceOf(EolState);
        expect(state.id).toBe('text.unify.win');
        expect(state.isNone).toBe(false);
        expect(state.isEmpty).toBe(false);
        expect(state.isBlank).toBe(false);
        expect(state.isHas).toBe(true);
        expect(state.isLine).toBe(false);
        expect(state.isText).toBe(true);
        expect(state.isMix).toBe(false);
        expect(state.isUnify).toBe(true);
        expect(state.isUnix).toBe(false);
        expect(state.isWin).toBe(true);
    });
});
describe('EolHandle', () => {
    test('Diff', () => expect(EolHandle.Diff).toBe(EolDiffHandle) );
    test('Mix', () => expect(EolHandle.Mix).toBe(EolMixHandle) );
    describe('constructor(unix, empty)', () => {
        const handle = new EolHandle(Eol.unix, Eol.State.empty);
        expect(handle.unify).toBeInstanceOf(EolDiffHandle)
    }
    test('Diff.unify' x=>expect(EolHandle.Diff.unify).toBeInstanceOf(EolDiffHandle) );
});
