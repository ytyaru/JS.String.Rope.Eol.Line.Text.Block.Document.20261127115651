const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const tryS = s => {if('string'!==typeof s){throw new TypeError(`sはString値であるべきです。`)}}
class EolError extends Error {constructor(m){super(m);this.name='EolError';}}
class EolStateError extends EolError {constructor(m){super(m);this.name='EolStateError';}}
class EolHandleError extends EolError {constructor(m){super(m);this.name='EolHandleError';}}
class EolDiffHandleError extends EolHandleError {constructor(m){super(m);this.name='EolDiffHandleError';}}
class EolDiffHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolDiffHandleThrowError';}}
class EolMixHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolMixHandleThrowError';}}
export class Eol {
    static #codes = fixed([
        ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
        ['win', '\r\n', /\r\n/g, '\\r\\n'],
    ]);
    static get(id) {return this.#codes.filter(a=>a[0]===id)}
    static has(id) {return !!this.get(id)}
    static getCode(id) {return this.get(id)?.[1]}
    static getReg(id) {return this.get(id)?.[2]}
    static getRegStr(id) {return this.get(id)?.[3]}
    static #unix;
    static #win;
    static get unix() {return (this.#unix ??= new this(this.#codes[0][0]))};
    static get win() {return (this.#win ??= new this(this.#codes[1][0]))};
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
    //count(s) {return (s.match(this.#reg) || []).length}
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
export const inspect = (str) => {
    tryS(str);
    if (0===str.length) return EolState.empty;
    if (/^[\s\p{C}]+$/u.test(str)) return EolState.blank;
    const totals = EolState.unify.map(s=>[s.leaf, Eol[s.leaf].count(str)]).sort((a,b)=>b[1]-a[1]);
    const kindNum = totals.filter(t=>0<t[1]).length;
    return EolState[0===kindNum ? 'line' : 1 < kindNum ? 'mix' : totals[0][0]];
}
Object.defineProperty(Eol, 'inspect', {value:inspect});
export class EolHandle {
    #expected; #actual; #method;
    constructor(expected, actual, method) {
        if (!(expected instanceof Eol)) {throw new TypeError(`expected は Eol インスタンスであるべきです。`)}
        if (!(actual instanceof EolState)) {throw new TypeError(`actual は EolState インスタンスであるべきです。`)}
        if ('function'!==typeof method) {throw new TypeError(`metho は function であるべきです。`)}
        this.#expected = expected;
        this.#actual = actual;
        this.#method = method;
    }
    //handle(s) {throw new EolHandleError(`オーバーライドすべきです。`)}
    handle(s) {return this.#method(this.#expected, this.#actual, s)}
    get expected() {return this.#expected}
    get actual() {return this.#actual}
}
export class EolDiffHandle extends EolHandle {
    static #unify(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    static #throw() {throw new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
    static #UNIFY;
    static #THROW;
//    static get unity(expected, actual) {return (this.#UNIFY ??= new EolDiffHandle(expected, actual, this.#unify.bind(this)))}
//    static get throw(expected, actual) {return (this.#THROW ??= new EolDiffHandle(expected, actual, this.#throw.bind(this)))}
    #handle;
    constructor(expected, actual) {super(expected, actual); this.#handle=handle;}
    handle(s) {return this.#handle(expected, actual, s)}
    get unity() {return (this.#UNIFY ??= new EolDiffHandle(this.expected, this.actual, this.#unify.bind(this)))}
    get throw() {return (this.#THROW ??= new EolDiffHandle(this.expected, this.actual, this.#throw.bind(this)))}
}
export class EolMixHandle extends EolHandle {
    static #ignore(expected, actual, s) {return s}
    static #unify(expected, actual, s) {return s.replaceAll(expected.reg, expected.code)}
    static #throw() {throw new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`)}
    static #IGNORE;
    static #UNIFY;
    static #THROW;
//    static get unity(expected, actual) {return (this.#UNIFY ??= new EolMixHandle(expected, actual, this.#unify.bind(this)))}
//    static get throw(expected, actual) {return (this.#THROW ??= new EolMixHandle(expected, actual, this.#throw.bind(this)))}
    #method;
    constructor(expected, actual, method) {super(expected, actual); this.#method=method;}
    get ignore() {return (this.#IGNORE ??= new EolMixHandle(this.expected, this.actual, this.#ignore.bind(this)))}
    get unity() {return (this.#UNIFY ??= new EolMixHandle(this.expected, this.actual, this.#unify.bind(this)))}
    get throw() {return (this.#THROW ??= new EolMixHandle(this.expected, this.actual, this.#throw.bind(this)))}
//    handle(s) {return this.#actual.isMix ? this.#method(this.expected, this.actual, this.#method) : s}
}
Object.defineProperty(EolHandle, 'Diff', {get(){return EolDiffHandle}});
Object.defineProperty(EolHandle, 'Mix', {get(){return EolMixHandle}});
