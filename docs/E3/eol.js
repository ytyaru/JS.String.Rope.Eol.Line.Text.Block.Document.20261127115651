// 共通
const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const def = Object.defineProperty.bind(Object);
const defs = (self,A) => { for (let [k, v] of A) {def(self,k,v)} }
const defG = (self,k,v) => def(self,k,{ get() {return v} });
const defGs = (self,A) => { for (let [k, v] of A) {defG(self,k,v)} }
const repeatElements = (arr, count = 2) => arr.map((item) => Array(count).fill(item));
// mode
const modes = fixed([
    ['none', null, null],
    ['unix', '\n', /(?<!\r)\n/g],
    ['win', '\r\n', /\r\n/g],
    ['any', null, null],
]);

class EolModes {
    static #ids = modes.map(m=>m[0]).flat();
    static #unifyIds = modes.filter(m=>m[2]).map(m=>m[0]).flat();
    static get ids() {return this.#ids}
    static get unifyIds() {return this.#unifyIds}
    static get(v) {const i = /^[a-z]+$/.test(v) ? 0 : 1; return modes.filter(m=>m[i]===v)?.[0]}
    static getCode(v) {return this.get(v)[0]}
    static getReg(v) {return this.get(v)[1]}
    static some(v) {return this.#ids.some(x=>x===v)}
    static isUnify(v) {return this.#unifyIds.includes(v)}
}
class EolMode {
    static #p={};
    static { defs(this, EolModes.ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id; #code; #reg;
    constructor(id) {
        if (!EolModes.some(id)) {throw new Error(`idが不正値です。${EolModes.ids}のいずれかのみ有効です。`)}
        const r = EolModes.get(id);
        this.#id = r[0]; this.#code = r[1]; this.#reg = r[0];
    }
    get id() {return this.#id};
    get code() {return this.#code};
    get reg() {return this.#reg};
    get isUnify() {return EolModes.isUnify(this.#id)}
    count(s) {return (s.match(this.#reg) || []).length}
}
// state
//const states = fixed(repeatElements('none unix win mix'.split(' ')));
class EolState {
    static #ids = Object.freeze('none unix win mix'.split(' '));
    static #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    static get(s) {
        const totals = EolModes.unifyIds.map(m=>[m, EolMode[m].count(s)]);
        const kindNum = totals.filter(t=>0<t[1]);
        return 0===kindNum ? this.none
            : 1<kindNum ? this.mix
            : ('win'===totals[0][0]) ? this.win
            : this.unix;
    }
    #id;
    constructor(id) {
        if (!EolState.#ids.includes(id)) {throw new Error(`idが不正値です。${EolState.#ids}のいずれかのみ有効です。`)}
        this.#id = id;
    }
    get id() {return this.#id};
    get(s) {return EolState.get(s)}
}
// handle
//const eolDiffHandle = fixed(repeatElements('unify throw'.split(' ')));
//const eolMixHandle = fixed(repeatElements('unix win throw'.split(' ')));
class EolDiffHandle {
    static #ids=['unify','throw'], #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id;
    constructor(id) {
        if (!EolDiffHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。実際値:${id}, 期待値:${EolDiffHandle.#ids}`)}
        this.#id=id;
    }
}
class EolMixHandle {
    static #ids = ['ignore','unix','win','throw'], #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id;
    constructor(id) {
        if (!EolMixHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。実際値:${id}, 期待値:${EolDiffHandle.#ids}`)}
        this.#id=id;
    }
}
class EolHandleOption {
    static get Diff() {return EolDiffHandle}
    static get Mix() {return EolMixHandle}
    static new(diff, mix) {return new EolHandleOption(diff, mix)}
    static #default = null
    static get default() {return (this.#default ??= new EolHandleOption(EolDiffHandle.unify, EolMixHandle.unix)}
    #diff; #mix;
    constructor(diff, mix) {
        if (!(diff instanceof EolDiffHandle)) {throw new TypeError(`diffはEolDiffHandleインスタンスであるべきです。`)}
        if (!(mix instanceof EolMixHandle)) {throw new TypeError(`mixはEolMixHandleインスタンスであるべきです。`)}
        this.#diff = diff;
        this.#mix = mix;
    }
    get diff() {return this.#diff}
    get mix() {return this.#mix}
}
class EolHandle {
    static get Option() {return EolHandleOption}
    static handle(s, mode=EolMode.unix, options=EolHandleOption.default) {
        if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        if (!(options instanceof EolHandleOption)) {throw new TypeError(`optionsはEolHandleOptionインスタンスであるべきです。`)}
        const state = EolState.get(s);
        const isOne = 'win unix'.split(' ').some(x=>x===mode.id);
        /*
        if (state.id===mode.id) {return s}
        if (EolMode.none===mode.id) {throw new EolNoneHandleError(`改行コードが存在しないことを期待されているのに存在します。`)}
        if (state.none && mode.isUnify) {throw new EolNoneHandleError(`改行コードが存在することを期待されているのに存在しません。`)}
        if (this.#isDiff(state)) {
            if (EolDiffHandle.throw===options.diff) {throw new EolDiffThrowHandleError(`期待した改行コードと異なります。統一はされているのでoptions.diff=EolDiffHandle.unifyでEolModeで指定した期待値に置換することも可能です。mode:${mode.id}, state:${state.id}, options:${options}`)}
//            return #toExpected(s, mode);
//            return s.replaceAll(EolModes.getReg(mode.id)modes.find(m=>m[0]===mode.id)?.[2], mode.code)
//            return s.replaceAll(this.#getMixReg(mix), mode.code);
            return this.#toMixUnify(s, mode, options.mix);
        }
        if (state.mix && isOne) {
            if (EolMixHandle.throw===options.mix) {throw new EolMixThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            //return (EolMixHandle.ignore===options.mix) ? s : s.replaceAll(this.#getMixReg(mix), mode.code);
            return (EolMixHandle.ignore===options.mix) ? s : this.#toMixUnify(s, mode, options.mix);
        }
        return s;
        */
        if (state.id===mode.id) {return [s,state]}
        if (EolMode.none===mode.id) {throw new EolNoneHandleError(`改行コードが存在しないことを期待されているのに存在します。`)}
        if (state.none && mode.isUnify) {throw new EolNoneHandleError(`改行コードが存在することを期待されているのに存在しません。`)}
        if (this.#isDiff(state)) {
            if (EolDiffHandle.throw===options.diff) {throw new EolDiffThrowHandleError(`期待した改行コードと異なります。統一はされているのでoptions.diff=EolDiffHandle.unifyでEolModeで指定した期待値に置換することも可能です。mode:${mode.id}, state:${state.id}, options:${options}`)}
//            return #toExpected(s, mode);
//            return s.replaceAll(EolModes.getReg(mode.id)modes.find(m=>m[0]===mode.id)?.[2], mode.code)
//            return s.replaceAll(this.#getMixReg(mix), mode.code);
            return [this.#toMixUnify(s, mode, options.mix), state];
        }
        if (state.mix && isOne) {
            if (EolMixHandle.throw===options.mix) {throw new EolMixThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            //return (EolMixHandle.ignore===options.mix) ? s : s.replaceAll(this.#getMixReg(mix), mode.code);
            return [(EolMixHandle.ignore===options.mix) ? s : this.#toMixUnify(s, mode, options.mix), state];
        }
        return [s, state];
    }
    static #toMixUnify(s,mode,mix) {return s.replaceAll(this.#getMixReg(mix), mode.code)}
    static #getMixReg(mix) {return EolModes.getReg(EolMixHandle.win===mix ? 'win' : 'unix')}
    #option; #state;
    constructor(option=EolHandleOption.default) {
        if (!(option instanceof EolHandleOption)) {throw new TypeError(`optionはEolHandleOptionインスタンスであるべきです。`)}
        this.#option = option;
    }
    handle(s, mode=EolMode.unix) {return EolHandle.handle(s, mode, this.#option)}
    /*
    handle(s, mode=EolMode.unix) {
        const [state, s] = EolHandle.handle(s, mode, this.#option);
        this.#state = state;
        return s;
    }
    */
}
class Eol {
    static get Mode() {return EolMode}
    static get State() {return EolState}
    static get Handle() {return EolHandle}
    #mode; #handle; #state;
    constructor(mode, handle) {
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        if (!(handleinstanceof EolHandle)) {throw new TypeError(`handleはEolHandleインスタンスであるべきです。`)}
    }
    resolve(s) {
        const [state, s] = this.#handle.handle(s, this.#mode);
        this.#state = state;
        return s;
    }
    get mode() {return this.#mode}
    get handle() {return this.#handle}
    get state() {return this.#state}
}
