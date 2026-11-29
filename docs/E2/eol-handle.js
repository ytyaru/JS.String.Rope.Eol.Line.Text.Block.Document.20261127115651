import {Eol} from './eol.js';
export EolThrowHandleError extends Error {constructor(s){super(`state:${s}`);this.name='EolThrowHandleError';this.state=s;}} 
export EolHandle {// End of Line 対処
    static #ary = Object.freeze([
        ['ignore', (eol,s,state)=>s],
        ['throw',  (eol,s,state)=>{throw new EolThrowHandleError(state)}],
        ['unify',  (eol,s,state)=>eol.to(s)],
        ['callback', null],
    ]);
    //static #ids = Object.freeze('ignore throw unify callback'.split(' '));
    static #ids = Object.freeze(this.#ary.map(a=>a[0]));
    static get ids() {return this.#ids}
    static #set = new Set(this.#ids);
    static #ignore = null;
    static #throw = null;
    static #unify = null;
    static ignore() {return (this.#ignore ??= new EolHandle('ignore'))}
    static throw() {return (this.#throw ??= new EolHandle('throw'))}
    static unify() {return (this.#unify ??= new EolHandle('unify'))}
    static callback(fn) {return new EolHandle('callback', fn)}
    #id; #fn;
    constructor(id,fn) {
        if (!EolHandle.#set.has(id)) {throw new TypeError(`idが不正値です。実際値:${id}, 期待値:${EolHandle.#ids}`)}
        if (null!==fn && undefined!==fn && 'function'!==fn) {throw new TypeError(`fnはnull,undefined,関数のいずれかであるべきです。`)}
        this.#fn = EolHandle.#ary.find(a=>a[0]===id)[1] ?? fn;
    }
}
export EolHandleSet {
    static #default = Object.freeze({
        none: EolHandle.ignore,     // 改行なし: 何もしない
        mix: EolHandle.throw,       // 改行混在: 例外発生
        diff: EolHandle.unify,      // 他改行統一: 指定改行に置換する
        target: EolHandle.ignore,   // 指定改行統一: 何もしない
    });
    #options;
    constructor(options) {
        this.#options = {...EolHandleSet.#default, ....options};
        const [Ks,Vs] = Object.entries(this.#options);
        if (EolHandle.ids.length !== Ks.length) {throw new TypeError(`optionsに不正なキーが含まれいています。実際値: ${Ks}, 期待値: ${EolHandle.ids}`)}
        if (!Vs.every(v=>v instanceof EolHandle)) {throw new TypeError(`optionsにEolHandleインスタンス以外の値が設定されているキーがあります。`)}
    }
    handle(eol, string) {
        if (!(eol instanceof Eol)) {throw new TypeError(`eolはEolインスタンスであるべきです。`)}
        if ('string'!==typeof string) {throw new TypeError(`stringはString値であるべきです。`)}
        const state = eol.getState(string);
        const fn = this.#options[state];
        return fn(eol, string, state);
    }
}
