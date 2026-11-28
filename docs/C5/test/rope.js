import { describe, expect, test } from 'bun:test';
//import { Eol } from '../src/eol.js';
//import { Eol, EolSet, Rope, RopeHandleError } from '../src/rope.js';
import {Eol,EolSet,Rope,RopeError,RopeHandleError} from '../src/rope.js';

describe('Rope', () => {
    test('改行コードなし・LFのみの文字列をそのまま保持する', () => {
        const lineRope = Rope.new('plain text');
        expect(lineRope.string).toBe('plain text');
        expect(lineRope.eol).toBe('\n');

        const lfRope = Rope.try('line1\nline2\n');
        expect(lfRope.string).toBe('line1\nline2\n');
        expect(lfRope.eol).toBe(Rope.EOL);
    });

    test('isAutoNormalize が false のとき非LF改行で RopeError を投げる', () => {
        expect(() => new Rope('a\r\nb')).toThrow(RopeError);
        expect(() => new Rope('a\r\nb')).toThrow(/改行コードがLFに統一されていません。/);

        expect(() => Rope.try('a\nb\r\nc')).toThrow(RopeError);
        expect(() => Rope.try('a\nb\r\nc')).toThrow(/改行コードがLFに統一されていません。/);
    });

    test('isAutoNormalize が true のときデフォルト Eol で LF に正規化する（CR は除外される）', () => {
        const crlfRope = Rope.normalize('a\r\nb\r\nc');
        expect(crlfRope.string).toBe('a\nb\nc');

        // デフォルト Eol では CR は excludes に含まれるため置換されない
        const defaultMixedRope = Rope.new('a\r\nb\rc\nd', undefined, true);
        expect(defaultMixedRope.string).toBe('a\nb\rc\nd');
    });

    test('カスタム Eol インスタンス（CR を対象に含める）を渡して正規化できる', () => {
        const eolWithCr = new Eol([Eol.NEL, Eol.LS]);

        // CR を改行とみなすため、isAutoNormalize=false ではエラー
        expect(() => Rope.try('a\rb', eolWithCr)).toThrow(RopeError);
        expect(() => Rope.try('a\rb', eolWithCr)).toThrow(/改行コードがLFに統一されていません。/);

        // isAutoNormalize=true で CRLF と CR の両方が LF に正規化される
        const normalized = Rope.normalize('a\r\nb\rc\nd', eolWithCr);
        expect(normalized.string).toBe('a\nb\nc\nd');
    });

    test('不正な引数の型チェック（型・メッセージ検証）', () => {
        expect(() => new Rope(123)).toThrow(TypeError);
        expect(() => new Rope(123)).toThrow(/strはStringプリミティブ値であるべきです。/);

        expect(() => new Rope('abc', {})).toThrow(TypeError);
        expect(() => new Rope('abc', {})).toThrow(/eolはEolインスタンスであるべきです。/);
    });
});
