import {Table} from './table.js';
const EolCodes = new Table('id code reg regStr'.split(' '), [
    ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
    ['win', '\r\n', /\r\n/g, '\\r\\n'],
]);
//'unix win'.split(' ').map(x=>`unify.${x}`)
//const EolModes = new Table('id'.split(' '), 'none unify.unix unify.win mix any'.split(' ').map(id=>[id]));
//const EolStates = new Table('id'.split(' '), 'none unify.unix unify.win mix'.split(' ').map(id=>[id]));
// Modes (Expected)
//   any: どれでも良い（存在しない／混在する／一種類のみ／LF／CRLF、のどれでも良い）
//   none: 改行コードが存在しないことを期待している
//   has: 改行コードが存在する
//     mix: 混在することを期待している
//     unify: 改行コードが一種類だけに統一されていることを期待している
//       unix: 改行コードがLFだけ存在していることを期待している
//       win: 改行コードがCRLFだけ存在していることを期待している
const EolModes = new Table('id'.split(' '), 'any none mix unify unix win'.split(' ').map(id=>[id]));
// States (Actual)
//   none | line: 改行コードが存在しない
//   has | text: 改行コードが存在する
//     mix: 混在する
//     unify: 改行コードが一種類だけに統一されている
//       unix: 改行コードがLFだけ存在している
//       win: 改行コードがCRLFだけ存在している
const EolStates = new Table('id'.split(' '), 'none mix unix win'.split(' ').map(id=>[id]));
// 共通
const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const def = Object.defineProperty.bind(Object);
const defs = (self,A) => { for (let [k, v] of A) {def(self,k,v)} }
const repeatElements = (arr, count = 2) => arr.map((item) => Array(count).fill(item));
class EolError extends Error {constructor(m) {super(m);this.name=new.target.name;}}
class EolNoneHandleError extends EolError {}
class EolDiffThrowHandleError extends EolError {}
class EolMixThrowHandleError extends EolError {}
class EolMixDefinableError extends EolError {}
// mode
const modes = fixed([
    ['none', null, null, null],
    ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
    ['win', '\r\n', /\r\n/g, '\\r\\n'],
    ['any', null, null, null],
]);
class EolModes {
    static #ids = modes.map(m=>m[0]).flat();
    static #unifyIds = modes.filter(m=>m[2]).map(m=>m[0]).flat();
    static get ids() {return this.#ids}
    static get unifyIds() {return this.#unifyIds}
    static get(v) {const i = /^[a-z]+$/.test(v) ? 0 : 1; return modes.filter(m=>m[i]===v)?.[0]}
    //static get(v) {const i = /^[a-z]+$/.test(v) ? 0 : 1; return modes.filter(m=>m[i]===v)}
    static getCode(v) {return this.get(v)?.[1]}
    static getReg(v) {return this.get(v)?.[2]}
    static getRegStr(v) {return this.get(v)?.[3]}
    static getRepeatReg(id, n=1, greedy=false) {
        if (!(Number.isInteger(n) && 0<n)) {throw new TypeError(`0<nな整数であるべきです。`)}
        return new RegExp(`(${this.getRegStr(id)}){${n}${greedy ? ',' : ''}}`, 'g');
    }
    static some(v) {return this.#ids.some(x=>x===v)}
    static isUnify(v) {return this.#unifyIds.includes(v)}
}
class EolMode {
    static #p={};
    static { defs(this, EolModes.ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id; #code; #reg; #regStr;
    constructor(id) {
        if (!EolModes.some(id)) {throw new Error(`idが不正値です。${EolModes.ids}のいずれかのみ有効です。`)}
        const r = EolModes.get(id);
        this.#id = r[0]; this.#code = r[1]; this.#reg = r[2]; this.#regStr = r[3];
    }
    get id() {return this.#id};
    get code() {return this.#code};
    get reg() {return this.#reg};
    get regStr() {return this.#regStr};
    getRepeatReg(n, greedy) {return EolModes.getRepeatReg(this.#id, n, greedy)}
    get isUnify() {return EolModes.isUnify(this.#id)}
    get #diffNm() {return 'unix'===this.id ? 'win' : 'unix'}
    get diff() {
        if (!this.isUnify) {throw new Error(`差異modeはありません。idがunix/winのみ存在します。id:${this.id}`)}
        return EolMode[this.#diffNm];
    }
    count(s) {return (s.match(this.#reg) || []).length}
}
// state
class EolState {
    static #ids = Object.freeze('none unix win mix'.split(' '));
    static #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    static get(s) {
//        const totals = EolModes.unifyIds.map(m=>[m, EolMode[m].count(s)]);
        const totals = EolModes.unifyIds.map(m=>[m, EolMode[m].count(s)]).sort((a,b)=>b[1]-a[1]);
        const kindNum = totals.filter(t=>0<t[1]).length;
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
class EolDiffHandle {
    static #ids=['unify','throw']
    static #p={};
    static { defs(this, this.#ids.map(v=>[v, { get() {return (this.#p[v] ??= new this(v))} }])); }
    #id;
    constructor(id) {
        if (!EolDiffHandle.#ids.some(x=>x===id)) {throw new Error(`id不正値。実際値:${id}, 期待値:${EolDiffHandle.#ids}`)}
        this.#id=id;
    }
}
class EolMixHandle {
    static #ids = ['ignore','unix','win','throw']
    static #p={};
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
    static #default;
    static get default() {return (this.#default ??= new EolHandleOption(EolDiffHandle.unify, EolMixHandle.ignore))}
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
    static #default;
    static get default() {return (this.#default ??= new EolHandle())}
    static handle(s, mode=EolMode.unix, options=EolHandleOption.default) {// -> [置換後s, state]
        if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        if (!(options instanceof EolHandleOption)) {throw new TypeError(`optionsはEolHandleOptionインスタンスであるべきです。`)}
        const state = EolState.get(s);
        if (state.id===mode.id) {return [s, state]} // none, unix, win
        if (EolMode.none===mode && EolState.none!==state) {throw new EolNoneHandleError(`改行コードが存在しないことを期待されているのに存在します。mode:${mode.id}, state:${state.id}`)}
        if (mode.isUnify && EolState.none===state) {throw new EolNoneHandleError(`改行コードが存在することを期待されているのに存在しません。mode:${mode.id}, state:${state.id}`)}
        if (this.#isDiff(mode,state)) {
            if (EolDiffHandle.throw===options.diff) {throw new EolDiffThrowHandleError(`期待した改行コードと異なります。統一はされているのでoptions.diff=EolDiffHandle.unifyでEolModeで指定した期待値に置換することも可能です。mode:${mode.id}, state:${state.id}, options:${options}`)}
            return [s.replaceAll(mode.diff.reg, mode.code), state];
        }
        if (EolState.mix===state && mode.isUnify) {
            if (EolMixHandle.throw===options.mix) {throw new EolMixThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            return [(EolMixHandle.ignore===options.mix) ? s : this.#toMixUnify(s, mode, options.mix), state];
        }
        if (EolState.mix===state && EolMode.any===mode) {throw new EolMixDefinableError(`改行コードを特定できません。modeがanyかつstateがmixの時、改行コードがどれであるべきか特定できず対処できません。`)}
        return [s, state];
    }
    static #isDiff(mode,state) {return (EolMode.unix===mode && EolState.win===state) || (EolMode.win===mode && EolState.unix===state)}
    //static #toMixUnify(s,mode,mix) {return s.replaceAll(EolMode[this.#getMixReg(mix)].reg, mode.code)}
    static #toMixUnify(s,mode,mix) {return s.replaceAll(this.#getMixReg(mix), mode.code)}
    static #getMixReg(mix) {return EolMode[(EolMixHandle.win===mix ? 'win' : 'unix')].reg}
    #option;
    constructor(option=EolHandleOption.default) {
        if (!(option instanceof EolHandleOption)) {throw new TypeError(`optionはEolHandleOptionインスタンスであるべきです。`)}
        this.#option = option;
    }
    handle(s, mode=EolMode.unix) {return EolHandle.handle(s, mode, this.#option)}
}
export class Eol {
    static get Mode() {return EolMode}
    static get State() {return EolState}
    static get Handle() {return EolHandle}
    static #default;
    static get default() {return (this.#default ??= new Eol(this.Mode.unix, this.Handle.default))}
    #mode; #handle; #state;
    constructor(mode, handle) {
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        if (!(handle instanceof EolHandle)) {throw new TypeError(`handleはEolHandleインスタンスであるべきです。`)}
        this.#mode = mode;
        this.#handle = handle;
    }
    resolve(s) {
        const [S, state] = this.#handle.handle(s, this.#mode);
        this.#state = state;
        return S;
    }
    get mode() {return this.#mode}
    get handle() {return this.#handle}
    get state() {return this.#state}

    get id() {return this.#mode.id}
    get code() {return this.#mode.code}
    get reg() {return this.#mode.reg}
    get diff() {return this.#mode.diff}
    getRepeatReg(n, greedy) {return this.#mode.getRepeatReg(n, greedy)}
    count(s) {return this.#mode.count(s)}
}
