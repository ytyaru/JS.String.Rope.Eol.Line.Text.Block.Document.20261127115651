import { describe, expect, test } from 'bun:test';
import { Eol, EolType, EolValueError } from '../src/eol.js';

describe('Eol', () => {
    test('定数・静的プロパティ・excludeCands・excludes・defaultInstance', () => {
        expect(Eol.LF).toBe('\n');
        expect(Eol.CRLF).toBe('\r\n');
        expect(Eol.CR).toBe('\r');
        expect(Eol.NEL).toBe('\u0085');
        expect(Eol.LS).toBe('\u2028');

        expect(Eol.excludeCands.keys).toEqual(['CRLF', 'CR', 'NEL', 'LS']);
        expect(Eol.excludeCands.vals).toEqual(['\r\n', '\r', '\u0085', '\u2028']);
        expect(Eol.excludes).toEqual(['\r', '\u0085', '\u2028']);

        const def = Eol.defaultInstance;
        expect(def).toBeInstanceOf(Eol);
        expect(def.excludes).toEqual(['\r', '\u0085', '\u2028']);
    });

    test('4つの改行状態（Line / Text / DemiText / MixedText）の推論', () => {
        const line = Eol.infer('no newline text');
        expect(line).toBeInstanceOf(EolType.Line);
        expect(line.code).toBe('');

        const text = Eol.infer('a\nb\nc');
        expect(text).toBeInstanceOf(EolType.Text);
        expect(text.code).toBe('\n');

        const demi = Eol.infer('a\r\nb\r\nc');
        expect(demi).toBeInstanceOf(EolType.DemiText);
        expect(demi.code).toBe('\r\n');

        const mixed = Eol.infer('a\nb\r\nc');
        expect(mixed).toBeInstanceOf(EolType.MixedText);
        expect(mixed.code).toEqual(['\n', '\r\n']);
    });

    test('excludes による除外とインスタンスごとの設定（count / sortedBy / infer）', () => {
        // デフォルトでは CR, NEL, LS は除外されるため、CR だけの文字列は Line になる
        expect(Eol.infer('a\rb\rc')).toBeInstanceOf(EolType.Line);
        expect(Eol.infer('a\u0085b\u2028c')).toBeInstanceOf(EolType.Line);

        // CR を改行候補に含めるインスタンス
        const eolWithCr = new Eol([Eol.NEL, Eol.LS]);
        expect(eolWithCr.excludes).toEqual(['\u0085', '\u2028']);

        const inferred = eolWithCr.infer('a\rb\rc');
        expect(inferred).toBeInstanceOf(EolType.DemiText);
        expect(inferred.code).toBe('\r');

        const sorted = eolWithCr.sortedBy('a\rb\r\nc\rd');
        expect(sorted[0]).toEqual({ name: 'CR', code: '\r', num: 2 });
        expect(sorted[1]).toEqual({ name: 'CRLF', code: '\r\n', num: 1 });
    });

    test('DemiText / MixedText の normalize（CRLF と CR の二重改行防止を含む）', () => {
        const demi = new EolType.DemiText('\r\n');
        expect(demi.normalize('1\r\n2\r\n3')).toBe('1\n2\n3');

        const mixed = new EolType.MixedText(['\n', '\r\n', '\r']);
        expect(mixed.normalize('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
    });

    test('#validateExcludes のバリデーション例外（型・メッセージ検証）', () => {
        expect(() => new Eol('not-array')).toThrow(TypeError);
        expect(() => new Eol('not-array')).toThrow(
            /excludesにセットする値は配列でありその要素は全てStringであるべきです。/
        );

        expect(() => new Eol([123])).toThrow(TypeError);
        expect(() => new Eol([123])).toThrow(
            /excludesにセットする値は配列でありその要素は全てStringであるべきです。/
        );

        expect(() => new Eol(['INVALID'])).toThrow(EolValueError);
        expect(() => new Eol(['INVALID'])).toThrow(
            /excludesの要素に少なくとも１つ以上の不正値があります。/
        );

        expect(() => new Eol([Eol.LF])).toThrow(EolValueError);
        expect(() => new Eol([Eol.LF])).toThrow(
            /excludesの要素に少なくとも１つ以上の不正値があります。.*LF は excludes に含められません。/
        );

        expect(() => new Eol([Eol.CR, Eol.CR])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CR, Eol.CR])).toThrow(
            /excludesの要素に重複があります。/
        );

        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS])).toThrow(
            /excludesの要素数が意味を成しません。/
        );

        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS, Eol.LF])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS, Eol.LF])).toThrow(
            /excludesの要素数が多すぎます。/
        );
    });
});
