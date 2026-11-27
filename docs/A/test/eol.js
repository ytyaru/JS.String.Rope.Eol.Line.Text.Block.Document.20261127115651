import { describe, expect, test } from 'bun:test';
import { Eol, EolType, EolValueError } from '../src/eol.js';

describe('Eol', () => {
    test('定数・静的プロパティ・excludeCands・defaultInstance', () => {
        expect(Eol.LF).toBe('\n');
        expect(Eol.CRLF).toBe('\r\n');
        expect(Eol.CR).toBe('\r');
        expect(Eol.NEL).toBe('\u0085');
        expect(Eol.LS).toBe('\u2028');

        expect(Eol.excludeCands.keys).toEqual(['CRLF', 'CR', 'NEL', 'LS']);
        expect(Eol.excludeCands.vals).toEqual(['\r\n', '\r', '\u0085', '\u2028']);
        expect(Eol.excludes).toEqual(['\r', '\u0085', '\u2028']);
        expect(Eol.defaultInstance).toBeInstanceOf(Eol);
    });

    test('4つの改行状態（Line / Text / DemiText / MixedText）の推論', () => {
        expect(Eol.infer('no newline text')).toBeInstanceOf(EolType.Line);
        expect(Eol.infer('a\nb\nc')).toBeInstanceOf(EolType.Text);
        expect(Eol.infer('a\r\nb\r\nc')).toBeInstanceOf(EolType.DemiText);
        expect(Eol.infer('a\nb\r\nc')).toBeInstanceOf(EolType.MixedText);
    });

    test('excludes による除外とインスタンスごとの設定', () => {
        // デフォルトでは CR, NEL, LS は除外されるため、CR だけの文字列は Line になる
        expect(Eol.infer('a\rb\rc')).toBeInstanceOf(EolType.Line);

        // CR を改行候補に含めるインスタンス
        const eolWithCr = new Eol([Eol.NEL, Eol.LS]);
        const inferred = eolWithCr.infer('a\rb\rc');
        expect(inferred).toBeInstanceOf(EolType.DemiText);
        expect(inferred.code).toBe('\r');
        //expect(eolWithCr.getMost('a\rb\r\nc')?.name).toBe('CR');
        // CRとCRLFが同数の時
        expect(eolWithCr.getMost('a\rb\r\nc')?.name).toBe('CRLF');
        // CRのほうがCRLFより多い時
        expect(eolWithCr.getMost('a\rb\r\nc\rd')?.name).toBe('CR');
        // CRLFのほうがCRより多い時
        expect(eolWithCr.getMost('a\rb\r\nc\r\nd')?.name).toBe('CRLF');
    });

    test('DemiText / MixedText の normalize（CRLF と CR の二重改行防止を含む）', () => {
        const demi = new EolType.DemiText('\r\n');
        expect(demi.normalize('1\r\n2\r\n3')).toBe('1\n2\n3');

        const mixed = new EolType.MixedText(['\n', '\r\n', '\r']);
        expect(mixed.normalize('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
    });

    test('#validateExcludes のバリデーション例外', () => {
        expect(() => new Eol('not-array')).toThrow(TypeError);
        expect(() => new Eol([123])).toThrow(TypeError);

        expect(() => new Eol(['INVALID'])).toThrow(EolValueError);
        expect(() => new Eol([Eol.LF])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CR, Eol.CR])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS])).toThrow(EolValueError);
        expect(() => new Eol([Eol.CRLF, Eol.CR, Eol.NEL, Eol.LS, Eol.LF])).toThrow(EolValueError);
    });
});
