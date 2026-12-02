import { describe, expect, mock, test } from "bun:test";
import { inspect, EolState, Eol } from "../src/string.inspect.js";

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
    test(`('')`, () => {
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
});

