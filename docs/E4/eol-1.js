// 共通
const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const def = Object.defineProperty.bind(Object);
const defs = (self,A) => { for (let [k, v] of A) {def(self,k,v)} }
const defG = (self,k,v) => def(self,k,{ get() {return v} });
//const defG = (self,k,v) => Object.defineProperty(this, k, { get() {return v} });
const defGs = (self,A) => { for (let [k, v] of A) {defG(self,k,v)} }
const repeatElements = (arr, count = 2) => arr.map((item) => Array(count).fill(item));
//const NEW = Symbol();
// mode
const modes = fixed([
    ['none', null, null],
    ['unix', '\n', /(?<!\r)\n/g],
    ['win', '\r\n', /\r\n/g],
    ['any', null, null],
]);
class EolMode {
    static #none, #unix, #win, #any;
    static get none() {return (this.#none ??= new EolMode('none')}
    static get unix() {return (this.#unix ??= new EolMode('unix')}
    static get win() {return (this.#win ??= new EolMode('win')}
    static get any() {return (this.#any ??= new EolMode('any')}
    #id; #code; #reg;
    constructor(id) {
        if (!modes.includes(id)) {throw new Error(`idが不正値です。${modes.map(m=>m[0])}のいずれかのみ有効です。`)}
        const r = modes.find(a=>a[0]===id);
        this.#id = r[0]; this.#code = r[1]; this.#reg = r[0];
    }
    get id() {return this.#id};
    get code() {return this.#code};
    get reg() {return this.#reg};
    count(s) {return (s.match(this.#reg) || []).length}
}
// state
const states = fixed(repeatElements('none unix win mix'.split(' ')));
class EolState {
    static #none, #unix, #win, #any;
    static get none() {return (this.#none ??= new EolState('none')}
    static get unix() {return (this.#unix ??= new EolState('unix')}
    static get win() {return (this.#win ??= new EolState('win')}
    static get mix() {return (this.#any ??= new EolState('mix')}
    static get(s) {
        const exists = modes.filter(m=>m[2]);
        const totals = exists.map(e=>[e[0], EolMode[e[0]].count(s)]);
        const kindNum = totals.filter(t=>0<t[1]);
        return 0===kindNum ? this.none
            : 1<kindNum ? this.mix
            : ('win'===totals[0][0]) ? this.win
            : this.unix;
    }
    #id;
    constructor(id) {
        if (!states.includes(id)) {throw new Error(`idが不正値です。${states.map(m=>m[0])}のいずれかのみ有効です。`)}
        const r = states.find(a=>a[0]===id);
        this.#id = r[0];
    }
    get id() {return this.#id};
    get(s) {
        const exists = modes.filter(m=>m[2]);
        const totals = exists.map(e=>[e[0], EolMode[e[0]].count(s)]);
        const kindNum = totals.filter(t=>0<t[1]);
        return 0===kindNum ? EolState.none
            : 1<kindNum ? EolState.mix
            : ('win'===totals[0][0]) ? EolState.win
            : EolState.unix;
    }
}
// handle
const eolDiffHandle = fixed(repeatElements('unify throw'.split(' ')));
const eolMixHandle = fixed(repeatElements('unix win throw'.split(' ')));
class EolDiffHandle {
    /*
//    static {defs(this,repeatElements('unify throw'.split(' ')))}
    #p = {};
    static {
        for (let k of ['unify','throw']) {
            Object.defineProperty(this, k, { get() {return (this.#p[k] ??= new EolDiffHandle(k))} });
        }
    }
    */
    static #ids=['unify','throw'], #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id;
    constructor(id) {
        if (!EolDiffHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。実際値:${id}, 期待値:${EolDiffHandle.#ids}`)}
        this.#id=id;
    }

}
class EolDiffHandle {
    static #ids = ['unify','throw'];
    static #unify, #throw;
    static get unify() {return (this.#unify ??= new EolDiffHandle('unify')}
    static get throw() {return (this.#throw ??= new EolDiffHandle('throw')}
    #id;
    constructor(id) {
        if (!EolDiffHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。`)}
        this.#id=id;
    }
}
class EolMixHandle {
    static #ids = ['unix','win','throw'];
    static #unix, #win, #throw;
    static get unix() {return (this.#unix ??= new EolMixHandle('unix')}
    static get win() {return (this.#win ??= new EolMixHandle('win')}
    static get throw() {return (this.#throw ??= new EolMixHandle('throw')}
    #id;
    constructor(id) {
        if (!EolMixHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。`)}
        this.#id=id;
    }
}
class EolHandle {
    static get Diff() {return EolDiffHandle}
    static get Mix() {return EolMixHandle}
    static handle(s, mode=EolMode.unix, options=null) {
        if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
        if (!options) options = {};
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        const state = EolState.get(s);
        const options = {...{diff:'unify', mix:'unix'}, ...options};
        const isOne = 'win unix'.split(' ').some(x=>x===mode.id);
        if (state.id===mode.id) {return s}
        if (EolMode.none===mode.id) {throw new EolNoneHandleError(`改行コードが存在しないことを期待されているのに存在します。`)}
        if (state.none && isOne) {throw new EolNoneHandleError(`改行コードが存在することを期待されているのに存在しません。`)}
        if (this.#isDiff(state)) {
            if ('throw'===options.diff) {throw new EolDiffThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            return #toExpected(s, mode);
        }
        if (state.mix && isOne) {
            if ('win unix'.split(' ').every(x=>x!==options.mix))) {throw new EolMixThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            const toNm = this.#diffNm(options.mix);
            return s.replaceAll(options.mix, modes.find(m=>m[0]===toNm)?.[2]);
        }
        return s;
    }
    static #diffNm(v) {
        if ('win unix'.split(' ').every(x=>x!==v))) {throw new Error(`vはwin,unixのいずれかのみ有効です。`)}
        return 'unix'===v ? 'win' : 'unix';
    }
    static #isDiff(state) {return EolMode.unix===state.win || EolMode.win===state.unix}
    static #toExpected(s, mode) {return s.replaceAll(modes.find(m=>m[0]===mode.id)?.[2], mode.code)}
    #isDiffThrow; #mix; #options;
    constructor(isDiffThrow=false, mix='unix') {
        if ('boolean'!==typeof isDiffThrow) {throw new TypeError(`isDiffThrowは真偽値のみ有効です。`)}
        if ('unix win throw'.split(' ').some(x=>x===mix)) {throw new TypeError(`mixはunix win throwのいずれかのみ有効です。`)}
        this.#isDiffThrow = isDiffThrow;
        this.#mix = mix;
        this.#options = {diff:isDiffThrow ? 'throw' : 'unify', mix};
    }
    handle(s, mode=EolMode.unix) {return EolHandle.handle(s, mode, this.#options)}
}

