const eolAry = Object.freeze([
    ['LF', '\n', (s) => (s.match(/(?<!\r)\n/g) || []).length],
    ['CRLF', '\r\n', (s) => (s.match(/\r\n/g) || []).length],
    ['CR', '\r', (s) => (s.match(/\r(?!\n)/g) || []).length],
    ['NEL', '\u0085', (s) => (s.match(/\u0085/g) || []).length],
    ['LS', '\u2028', (s) => (s.match(/\u2028/g) || []).length],
]);

const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(
        eolAry.map(([name, code, count]) => Object.freeze({ name, code, count }))
    ),
    named: Object.freeze(
        eolAry.reduce((o, [name, code]) => {
            o[name] = code;
            return o;
        }, {})
    ),
});

export class EolValueError extends Error {
    constructor(msg) {
        super(msg);
        this.name = 'EolValueError';
    }
}

export class EolInferError extends Error {
    constructor(msg) {
        super(msg);
        this.name = 'EolInferError';
    }
}

export class EolType {
    constructor(code) {
        this._ = Object.freeze({ code });
    }
    get code() {
        return this._.code;
    }
}

class Line extends EolType {
    constructor() {
        super('');
    }
}

class Text extends EolType {
    constructor() {
        super(EoL.named.LF);
    }
}

class DemiText extends EolType {
    constructor(code) {
        super(code);
    }
    normalize(str) {
        return str.replaceAll(this.code, EoL.named.LF);
    }
}

class MixedText extends EolType {
    constructor(codes) {
        super(Object.freeze(codes));
    }
    normalize(str) {
        const targets = this.code.filter((c) => c !== EoL.named.LF);
        // CRLF を CR より先に置換して二重改行化を防ぐ
        const ordered = [...targets].sort((a, b) => b.length - a.length);
        return ordered.reduce((s, c) => s.replaceAll(c, EoL.named.LF), str);
    }
}

EolType.Line = Line;
EolType.Text = Text;
EolType.DemiText = DemiText;
EolType.MixedText = MixedText;

export class Eol {
    static {
        for (const [name, code] of EoL.arys) {
            Object.defineProperty(this, name, {
                get() {
                    return code;
                },
                enumerable: true,
            });
        }
    }

    static #defaultInstance = null;
    static get defaultInstance() {
        return (this.#defaultInstance ??= new Eol());
    }

    static get raw() {
        return EoL;
    }

    static #excludes = Object.freeze([EoL.named.CR, EoL.named.NEL, EoL.named.LS]);
    static get excludes() {
        return this.#excludes;
    }

    static #validateExcludes(v) {
        if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) {
            throw new TypeError(`excludes は文字列配列である必要があります: ${v}`);
        }
        if (!v.every((x) => EoL.vals.includes(x))) {
            throw new EolValueError(`excludes に不正な値が含まれています。${EoL.keys.join(', ')} のいずれかを指定してください。`);
        }
        if (v.includes(EoL.named.LF)) {
            throw new EolValueError('LF は excludes に含められません。');
        }
        if (EoL.vals.length <= v.length) {
            throw new EolValueError('excludes の要素数が多すぎます。');
        }
    }

    static filterdBy(str, excludes = Eol.excludes) {
        this.#validateExcludes(excludes);
        return EoL.objs.filter((o) => !excludes.includes(o.code));
    }

    static count(str, excludes = Eol.excludes) {
        return this.filterdBy(str, excludes).map((o) => ({
            name: o.name,
            code: o.code,
            num: o.count(str),
        }));
    }

    static sortedBy(str, excludes = Eol.excludes) {
        return this.count(str, excludes).sort((a, b) => b.num - a.num);
    }

    static getMost(str, excludes = Eol.excludes) {
        return this.sortedBy(str, excludes)[0];
    }

    static infer(str, excludes = Eol.excludes) {
        const included = this.sortedBy(str, excludes).filter((o) => o.num > 0);
        if (included.length === 0) {
            return new EolType.Line();
        }
        if (included.length === 1) {
            return included[0].name === 'LF'
                ? new EolType.Text()
                : new EolType.DemiText(included[0].code);
        }
        return new EolType.MixedText(included.map((o) => o.code));
    }

    #excludes;

    constructor(excludes = Eol.excludes) {
        Eol.#validateExcludes(excludes);
        this.#excludes = Object.freeze([...excludes]);
    }

    get excludes() {
        return this.#excludes;
    }

    filterdBy(str) {
        return Eol.filterdBy(str, this.#excludes);
    }

    sortedBy(str) {
        return Eol.sortedBy(str, this.#excludes);
    }

    getMost(str) {
        return Eol.getMost(str, this.#excludes);
    }

    infer(str) {
        return Eol.infer(str, this.#excludes);
    }
}
