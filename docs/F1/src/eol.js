const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const tryS = s => {if('string'!==typeof s){throw new TypeError(`sはString値であるべきです。`)}}
export class EolError extends Error {constructor(m){super(m);this.name='EolError';}}
export class EolStateError extends EolError {constructor(m){super(m);this.name='EolStateError';}}
export class EolHandleError extends EolError {constructor(m){super(m);this.name='EolHandleError';}}
export class EolDiffHandleError extends EolHandleError {constructor(m){super(m);this.name='EolDiffHandleError';}}
export class EolDiffHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolDiffHandleThrowError';}}
export class EolMixHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolMixHandleThrowError';}}
export class Eol {
    static #codes = fixed([
        ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
        ['win', '\r\n', /\r\n/g, '\\r\\n'],
    ]);
    static get(id) {return this.#codes.find(a=>a[0]===id)}
    static has(id) {return !!this.get(id)}
    static getCode(id) {return this.get(id)?.[1]}
    static getReg(id) {return this.get(id)?.[2]}
    static getRegStr(id) {return this.get(id)?.[3]}
    static #unix;
    static #win;
    static get unix() {return (this.#unix ??= new this(this.#codes[0][0]))};
    static get win() {return (this.#win ??= new this(this.#codes[1][0]))};
    static inspect(str) {
        tryS(str);
        if (0===str.length) return EolState.empty;
        if (/^[\s\p{C}]+$/u.test(str)) return EolState.blank;
        const totals = EolState.unify.map(s=>[s.leaf, Eol[s.leaf].count(str)]).sort((a,b)=>b[1]-a[1]);
        const kindNum = totals.filter(t=>0<t[1]).length;
        return EolState[0===kindNum ? 'line' : 1 < kindNum ? 'mix' : totals[0][0]];
    }
    #id; #code; #reg; #regStr;
    constructor(id) {
        if(!Eol.#codes.find(a=>a[0]===id)){throw new EolError(`id不正値。`)}
        const r = Eol.#codes.find(a=>a[0]===id);
        this.#id = id;
        this.#code = r[1];
        this.#reg = r[2];
        this.#regStr = r[3];
    }
    get id() {return this.#id}
    get code() {return this.#code}
    get reg() {return this.#reg}
    get regStr() {return this.#regStr}
    count(s) {tryS(s); return (s.match(this.#reg) || []).length}
    get diff() {return this===Eol.win ? Eol.unix : Eol.win};
}
export class EolState {
    static #ids = Object.freeze('empty blank line text.mix text.unify.unix text.unify.win'.split(' '));
    static #empty = null;
    static #blank = null;
    static #line = null;
    static #mix = null;
    static #unix = null;
    static #win = null;
    static get empty() {return (this.#empty ??= new this(this.#ids[0]))}
    static get blank() {return (this.#blank ??= new this(this.#ids[1]))}
    static get line() {return (this.#line ??= new this(this.#ids[2]))}
    static get mix() {return (this.#mix ??= new this(this.#ids[3]))}
    static get unix() {return (this.#unix ??= new this(this.#ids[4]))}
    static get win() {return (this.#win ??= new this(this.#ids[5]))}
    static get text() {return [this.mix, this.unix, this.win]}
    static get unify() {return [this.unix, this.win]}
    #id;
    constructor(id) {if(!EolState.#ids.includes(id)){throw new EolStateError(`id不正値。`)} this.#id=id;}
    get id() {return this.#id}
    get leaf() {return this.#id.split('.').at(-1)}
    get isNone() {return EolState.#ids.slice(0,2).some(x=>x===this.#id)}
    get isEmpty() {return this.#id===EolState.#ids[0]}
    get isBlank() {return this.#id===EolState.#ids[1]}
    get isHas() {return !this.isNone} // line or text = not none
    get isLine() {return this.#id==='line'}
    get isText() {return /^text/.test(this.#id)}
    get isMix() {return this.#id==='text.mix'}
    get isUnify() {return /^text\.unify\./.test(this.#id)}
    get isUnix() {return this.#id==='text.unify.unix'}
    get isWin() {return this.#id==='text.unify.win'}
}
export class EolHandle {
    static #types;
    static get types() {
        return (this.#types ??= Object.freeze([
            EolDiffUnifyHandle,
            EolDiffThrowHandle,
            EolMixIgnoreHandle,
            EolMixUnifyHandle,
            EolMixThrowHandle,
        ]));
    }
    static has(t) {return this.types.includes(t)}
    static get Diff() {return EolDiffHandle}
    static get Mix() {return EolMixHandle}
    #expected; #actual; #method;
    constructor(expected, actual, method) {
        if (!(expected instanceof Eol)) {throw new TypeError(`expected は Eol インスタンスであるべきです。`)}
        if (!(actual instanceof EolState)) {throw new TypeError(`actual は EolState インスタンスであるべきです。`)}
        if ('function'!==typeof method) {throw new TypeError(`metho は function であるべきです。:${method}`)}
        this.#expected = expected;
        this.#actual = actual;
        this.#method = method;
    }
    handle(s) {return this.#method(this.#expected, this.#actual, s)}
    get expected() {return this.#expected}
    get actual() {return this.#actual}
}
export class EolDiffHandle extends EolHandle {
    static #types;
    static get types() {
        return (this.#types ??= Object.freeze([
            EolDiffUnifyHandle,
            EolDiffThrowHandle,
        ]));
    }
    static has(t) { return this.types.includes(t); }
    static get Unify() { return EolDiffUnifyHandle; }
    static get Throw() { return EolDiffThrowHandle; }
    static _isDiff(expected, actual) {return (actual.isUnify && expected.id!==actual.leaf)}
    static _method(expected, actual, s, method) {return this._isDiff(expected, actual) ? method(expected, actual, s) : s;}
    constructor(expected, actual, method) {super(expected, actual, method)}
//    get _isDiff() {return (this.actual.isUnify && this.expected.id!==this.actual.leaf)}
//    _method(expected, actual, s, method) {return this._isDiff ? method(expected, actual, s) : s;}
}
export class EolDiffUnifyHandle extends EolDiffHandle {
    //static #method(expected, actual, s) {return (actual.isUnify) ? s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    static #core(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    static #method(expected, actual, s) {return EolDiffHandle._method(expected, actual, s, this.#core.bind(this))}
    //constructor(expected, actual) {super(expected, actual, EolDiffUnifyHandle.#method.bind(EolDiffUnifyHandle))}
    constructor(expected, actual) {super(expected, actual, EolDiffUnifyHandle.#method.bind(EolDiffUnifyHandle))}
    //constructor(expected, actual) {super(expected, actual, EolDiffHandle._method(expected, actual, s, EolDiffUnifyHandle.#method.bind(EolDiffUnifyHandle)).bind(EolDiffUnifyHandle)}
}
export class EolDiffThrowHandle extends EolDiffHandle {
    static #core(expected, actual, s) {throw new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
    static #method(expected, actual, s) {return EolDiffHandle._method(expected, actual, s, this.#core.bind(this))}
//        if(actual.isUnify && expected.id!==actual.leaf){throw new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
//        return s;
//    }
    constructor(expected, actual) {super(expected, actual, EolDiffThrowHandle.#method.bind(EolDiffThrowHandle))}
}
export class EolMixHandle extends EolHandle {
    static #types;
    static get types() {
        return (this.#types ??= Object.freeze([
            EolMixIgnoreHandle,
            EolMixUnifyHandle,
            EolMixThrowHandle,
        ]));
    }
    static has(t) { return this.types.includes(t); }
    static get Ignore() { return EolMixIgnoreHandle; }
    static get Unify() { return EolMixUnifyHandle; }
    static get Throw() { return EolMixThrowHandle; }
    static _method(expected, actual, s, method) {return actual.isMix ? method(expected, actual, s) : s;}
    constructor(expected, actual, method) {super(expected, actual, method);}
}
export class EolMixIgnoreHandle extends EolMixHandle {
    static #method(expected, actual, s) {return s}
    constructor(expected, actual) {super(expected, actual, EolMixIgnoreHandle.#method.bind(EolMixIgnoreHandle))}
}
export class EolMixUnifyHandle extends EolMixHandle {
    //static #core(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    static #core(expected, actual, s) {return s.replaceAll(expected.diff.reg, expected.code)}

    static #method(expected, actual, s) {return EolMixHandle(expected, actual, s, this.#core.bind(this))}
    constructor(expected, actual) {super(expected, actual, EolMixUnifyHandle.#method.bind(EolMixUnifyHandle))}
}
export class EolMixThrowHandle extends EolMixHandle {
    static #core(expected, actual, s) {throw new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`)}
    static #method(expected, actual, s) {return EolMixHandle._method(expected, actual, s, this.#core.bind(this))}
//    static #method(expected, actual, s) {
//        if(actual.isMix){throw new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`)}
//        return s;
//    }
    constructor(expected, actual) {super(expected, actual, EolMixThrowHandle.#method.bind(EolMixThrowHandle))}
}
export class EolResolver {
    static get Handle() {return EolHandle}
    #eol; #handleTypes; #handles; #state;
    constructor(eol, ...handleTypes) {
        if (!(eol instanceof Eol)) {throw new TypeError(`eol は Eol インスタンスであるべきです。`)}
        if (!handleTypes.every(t=>EolHandle.has(t))) {throw new TypeError(`handleTypesは未指定または${EolHandle.types.map(t=>t.name)}のいずれかであるべきです。:${handleTypes}`)}
        if (2 < handleTypes.length) {throw new RangeError(`handleTypesはDiff系とMix系が1つずつ最大2つまでであるべきです。`)}
        const diffNum = handleTypes.filter(t=>EolDiffHandle.has(t)).length;
        const mixNum = handleTypes.filter(t=>EolMixHandle.has(t)).length;
        console.log('diffNum:', diffNum);
        if (0===diffNum) {handleTypes.push(EolHandle.Diff.Throw)}
        if (0===mixNum) {handleTypes.push(EolHandle.Mix.Ignore)}
        if (1 < diffNum) {throw new RangeError(`handleTypesに指定するDiff系は1つまでであるべきです。`)}
        if (1 < mixNum) {throw new RangeError(`handleTypesに指定するMix系は1つまでであるべきです。`)}
        this.#eol = eol;
        this.#handleTypes = handleTypes;
    }
    resolve(s) {
        const state = Eol.inspect(s);
        this.#handles = this.#handleTypes.map(H=>new H(this.#eol, state));
        console.log('this.#handles:', this.#handles);
        return this.#handles.reduce((s,h)=>h.handle(s), s);
    }
}
