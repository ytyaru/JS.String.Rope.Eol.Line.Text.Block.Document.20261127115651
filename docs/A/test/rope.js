import { describe, expect, test } from 'bun:test';
import { Eol } from '../src/eol.js';
import { Rope, RopeError } from '../src/rope.js';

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
        expect(() => Rope.try('a\nb\r\nc')).toThrow(RopeError);
    });

    test('isAutoNormalize が true のとき LF に正規化する', () => {
        const crlfRope = Rope.normalize('a\r\nb\r\nc');
        expect(crlfRope.string).toBe('a\nb\nc');

        const mixedRope = Rope.new('a\r\nb\rc\nd', undefined, true);
        //expect(mixedRope.string).toBe('a\nb\nc\nd');
        expect(mixedRope.string).toBe('a\nb\rc\nd'); // デフォルト設定だとCRは置換対象外なので残る
    });

    test('カスタム Eol インスタンス（excludes 変更）を渡して動作する', () => {
        const eolWithCr = new Eol([Eol.NEL, Eol.LS]);

        // CR を改行とみなすため、isAutoNormalize=false ではエラー
        expect(() => Rope.try('a\rb', eolWithCr)).toThrow(RopeError);

        // isAutoNormalize=true で CR が LF に正規化される
        const normalized = Rope.normalize('a\rb', eolWithCr);
        expect(normalized.string).toBe('a\nb');

        // デフォルトの Eol なら CR は除外されるためそのまま通る
        const defaultRope = Rope.try('a\rb');
        expect(defaultRope.string).toBe('a\rb');

        expect(Rope.normalize('A\rB\r\nC\nD', eolWithCr).string).toBe('A\nB\nC\nD'); // CRも置換対象
    });

    test('不正な引数の型チェック', () => {
        expect(() => new Rope(123)).toThrow(TypeError);
        expect(() => new Rope('abc', {})).toThrow(TypeError);
    });
});
