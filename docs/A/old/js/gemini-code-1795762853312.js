import { Eol, EolType } from './eol.js';

export class RopeError extends Error {
    constructor(msg) {
        super(msg);
        this.name = 'RopeError';
    }
}

export class Rope {
    static #isString(v) {
        return typeof v === 'string';
    }

    static #EOL = Eol.LF;
    static get EOL() {
        return this.#EOL;
    }

    static new(str, eol, isAutoNormalize = false) {
        return new Rope(str, eol, isAutoNormalize);
    }

    static try(str, eol) {
        return new Rope(str, eol, false);
    }

    static normalize(str, eol) {
        return new Rope(str, eol, true);
    }

    #string;
    #type;
    #isAutoNormalize;

    constructor(str, eol, isAutoNormalize = false) {
        if (!Rope.#isString(str)) {
            throw new TypeError('str は string プリミティブ値である必要があります。');
        }
        eol ??= Eol.defaultInstance;
        if (!(eol instanceof Eol)) {
            throw new TypeError('eol は Eol インスタンスである必要があります。');
        }

        let type = eol.infer(str);
        if (type instanceof EolType.DemiText || type instanceof EolType.MixedText) {
            if (!isAutoNormalize) {
                throw new RopeError(
                    `改行コードが LF に統一されていません。isAutoNormalize を true にすると自動で統一します。対象候補: ${Eol.raw.keys.join(', ')}`
                );
            }
            str = type.normalize(str);
            type = new EolType.Text();
        }

        this.#string = str;
        this.#type = type;
        this.#isAutoNormalize = Boolean(isAutoNormalize);
    }

    get string() {
        return this.#string;
    }

    get type() {
        return this.#type;
    }

    get eol() {
        return Rope.EOL;
    }

    get isAutoNormalize() {
        return this.#isAutoNormalize;
    }
}
