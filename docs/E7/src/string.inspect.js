const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
export class Eol {
    static #codes = fixed([
        ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
        ['win', '\r\n', /\r\n/g, '\\r\\n'],
    ]);
    static getCode(id) {return this.#codes.filter(a=>a[0]===id)?.[1]}
    static getReg(id) {return this.#codes.filter(a=>a[0]===id)?.[2]}
    static getRegStr(id) {return this.#codes.filter(a=>a[0]===id)?.[3]}
    static #unix;
    static #win;
    static get unix() {return (this.#unix ??= new this(this.#codes[0][0]))};
    static get win() {return (this.#win ??= new this(this.#codes[1][0]))};
    #id; #code; #reg; #regStr;
    //constructor(id) {this.#id=id;if(!Eol.#codes.find(a=>a[0]===id)){throw new Error(`id不正値。`)}}
    constructor(id) {
        if(!Eol.#codes.find(a=>a[0]===id)){throw new Error(`id不正値。`)}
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
    count(s) {if('string'!==typeof s){throw new TypeError(`sはString値であるべきです。`)} return (s.match(this.#reg) || []).length}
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
    constructor(id) {if(!EolState.#ids.includes(id)){throw new Error(`id不正値。`)} this.#id=id;}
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
    if('string'!==typeof str){throw new TypeError(`sはString値であるべきです。`)}
    if (0===str.length) return EolState.empty;
    if (/^[\s\p{C}]+$/u.test(str)) return EolState.blank;
    //const totals = EolState.unify.map(s=>[s.id, Eol[s.leaf].count(str)]).sort((a,b)=>b[1]-a[1]);
    const totals = EolState.unify.map(s=>[s.leaf, Eol[s.leaf].count(str)]).sort((a,b)=>b[1]-a[1]);
    const kindNum = totals.filter(t=>0<t[1]).length;
    return EolState[0===kindNum ? 'line' : 1 < kindNum ? 'mix' : totals[0][0]];
}
Object.defineProperty(Eol, 'inspect', {value:inspect});

