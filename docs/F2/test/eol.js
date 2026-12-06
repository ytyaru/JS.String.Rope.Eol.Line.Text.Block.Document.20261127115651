import { describe, expect, mock, test } from "bun:test";
import { Eol, EolState, EolHandle, EolDiffHandle, EolMixHandle, EolResolver, EolDiffHandleThrowError, EolMixHandleThrowError } from "../src/eol.js";

const to16 = (str) => [...new TextEncoder().encode(str)]
  .map((b) => b.toString(16).padStart(2, '0'))
  .join(' ');

test('defined', () => {
    expect(Eol).toBeDefined();
    expect(EolState).toBeDefined();
    expect(Eol.inspect).toBeDefined();
    expect(Eol.unix).toBeInstanceOf(Eol);
    expect(Eol.win).toBeInstanceOf(Eol);
    expect(Eol.State).toBe(EolState);
    expect(Eol.Handle).toBe(EolHandle);
    expect(Eol.Resolver).toBe(EolResolver);
});
describe('Eol', () => {
    test('unix', () => {
        expect(Eol.unix).toBeInstanceOf(Eol);
        expect(Eol.unix.id).toBe('unix');
    });
    test('win', () => {
        expect(Eol.win).toBeInstanceOf(Eol);
        expect(Eol.win.id).toBe('win');
    });
});
describe('Eol.inspect(s)', () => {
    test('()', () => expect(()=>Eol.inspect()).toThrow(new TypeError('sはString値であるべきです。')));
    test('(undefined)', () => expect(()=>Eol.inspect(undefined)).toThrow(new TypeError('sはString値であるべきです。')));
    test('(null)', () => expect(()=>Eol.inspect(null)).toThrow(new TypeError('sはString値であるべきです。')));
    test(`empty ('')`, () => {
        const state = Eol.inspect('');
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
        const state = Eol.inspect(v);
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
        const state = Eol.inspect(v);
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
        const state = Eol.inspect(v);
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
        const state = Eol.inspect(v);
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
        const state = Eol.inspect(v);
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
describe('EolResolver', () => {
    test('Handle', () => expect(EolResolver.Handle).toBe(EolHandle) );
    test('Handle.Diff', () => expect(EolResolver.Handle.Diff).toBe(EolDiffHandle) );
    test('Handle.Mix', () => expect(EolResolver.Handle.Mix).toBe(EolMixHandle) );
    describe('constructor()', () => {
        test(`()`, ()=>{expect(() => new EolResolver()).toThrow(new TypeError('eol は Eol インスタンスであるべきです。'))});
        test(`(Eol.unix)`, ()=>{expect(new EolResolver(Eol.unix)).toBeInstanceOf(EolResolver)});
        test(`(Eol.win)`, ()=>{expect(new EolResolver(Eol.win)).toBeInstanceOf(EolResolver)});
        describe('(Eol.unix)', () => {
            const r = new EolResolver(Eol.unix);
            test(`new`, ()=>{expect(r).toBeInstanceOf(EolResolver)});
            test(`resolve('A\r\n')`, ()=>{
                const source = 'A\r\n';
                const expected = 'A\n';
                expect(()=>r.resolve(source)).toThrow(new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`));
            });
            test(`resolve('A\n')`, ()=>{
                const source = 'A\n';
                const expected = 'A\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\r')`, ()=>{
                const source = 'A\r';
                const expected = 'A\r';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
        });
        describe('(Eol.win)', () => {
            const r = new EolResolver(Eol.win);
            test(`new`, ()=>{expect(r).toBeInstanceOf(EolResolver)});
            test(`resolve('A\r\n')`, ()=>{
                const source = 'A\r\n';
                const expected = 'A\r\n';
                const actual = r.resolve(source);
                console.log('actual:', to16(actual));
                expect(actual).toBe(expected);
            });
            test(`resolve('A\n')`, ()=>{
                const source = 'A\n';
                const expected = 'A\r\n';
                expect(()=>r.resolve(source)).toThrow(new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`));
            })
            test(`resolve('A\r')`, ()=>{
                const source = 'A\r';
                const expected = 'A\r';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
        });
        describe('(Eol.unix, Eol.Handle.Diff.Unify)', () => {
            const r = new Eol.Resolver(Eol.unix, Eol.Handle.Diff.Unify);
            test(`new`, ()=>{expect(r).toBeInstanceOf(EolResolver)});
            test(`resolve('A\r\n')`, ()=>{
                const source = 'A\r\n';
                const expected = 'A\n';
                //expect(()=>r.resolve(source)).toThrow(new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`));
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            });
            test(`resolve('A\n')`, ()=>{
                const source = 'A\n';
                const expected = 'A\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\r')`, ()=>{
                const source = 'A\r';
                const expected = 'A\r';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\nB\r\n')`, ()=>{
                const source = 'A\nB\r\n';
                expect(()=>r.resolve(source)).toThrow(new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`));
//                const expected = 'A\nB\n';
//                const actual = r.resolve(source);
//                expect(actual).toBe(expected);
            })
        });
        describe('(Eol.unix, Eol.Handle.Mix.Unify)', () => {
            const r = new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Unify);
            test(`new`, ()=>{expect(r).toBeInstanceOf(EolResolver)});
            test(`resolve('A\r\n')`, ()=>{
                const source = 'A\r\n';
                const expected = 'A\n';
                expect(()=>r.resolve(source)).toThrow(new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`));
//                const actual = r.resolve(source);
//                expect(actual).toBe(expected);
            });
            test(`resolve('A\n')`, ()=>{
                const source = 'A\n';
                const expected = 'A\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\r')`, ()=>{
                const source = 'A\r';
                const expected = 'A\r';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\nB\r\n')`, ()=>{
                const source = 'A\nB\r\n';
                const expected = 'A\nB\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
        });
        describe('(Eol.unix, Eol.Handle.Diff.Unify, Eol.Handle.Mix.Ignore)', () => {
            const r = new Eol.Resolver(Eol.unix, Eol.Handle.Diff.Unify, Eol.Handle.Mix.Ignore);
            test(`new`, ()=>{expect(r).toBeInstanceOf(EolResolver)});
            test(`resolve('A\r\n')`, ()=>{
                const source = 'A\r\n';
                const expected = 'A\n';
                //expect(()=>r.resolve(source)).toThrow(new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`));
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            });
            test(`resolve('A\n')`, ()=>{
                const source = 'A\n';
                const expected = 'A\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\r')`, ()=>{
                const source = 'A\r';
                const expected = 'A\r';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
            test(`resolve('A\nB\r\n')`, ()=>{
                const source = 'A\nB\r\n';
//                expect(()=>r.resolve(source)).toThrow(new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`));
//                const expected = 'A\nB\n';
                const expected = 'A\nB\r\n';
                const actual = r.resolve(source);
                expect(actual).toBe(expected);
            })
        });
        describe('(Eol.unix, 同系統複数)', () => {
            test(`(Eol.Handle.Diff.Unify, Eol.Handle.Diff.Throw)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Diff.Unify, Eol.Handle.Diff.Throw)).toThrow(new RangeError(`handleTypesに指定するEolDiffHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Diff.Unify, Eol.Handle.Diff.Unify)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Diff.Unify, Eol.Handle.Diff.Unify)).toThrow(new RangeError(`handleTypesに指定するEolDiffHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Diff.Throw, Eol.Handle.Diff.Throw)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Diff.Throw, Eol.Handle.Diff.Throw)).toThrow(new RangeError(`handleTypesに指定するEolDiffHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Ignore)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Ignore)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Unify)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Unify)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Throw)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Ignore, Eol.Handle.Mix.Throw)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Unify, Eol.Handle.Mix.Unify)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Unify, Eol.Handle.Mix.Throw)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Unify, Eol.Handle.Mix.Throw)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Unify, Eol.Handle.Mix.Throw)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
            test(`(Eol.Handle.Mix.Throw, Eol.Handle.Mix.Throw)`, ()=>expect(()=>new Eol.Resolver(Eol.unix, Eol.Handle.Mix.Throw, Eol.Handle.Mix.Throw)).toThrow(new RangeError(`handleTypesに指定するEolMixHandle系は1つまでであるべきです。`)));
        });

    });

});

