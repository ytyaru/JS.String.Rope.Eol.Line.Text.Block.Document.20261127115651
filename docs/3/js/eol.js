// 内部秘匿
const eolAry = Object.freeze([
    ['LF', '\n', s=>(s.match(/(?<!\/r)\/n/g) || []).length],
    ['CRLF', '\r\n', s=>(s.match(/\/r\/n/g) || []).length],
    ['CR', '\r', s=>(s.match(/\/r(?!\/n)/g) || []).length],
    ['NEL', '\u0085', s=>(s.match(/\u0085/g) || []).length],
    ['LS', '\u2028', s=>(s.match(/\u2028/g) || []).length],
]);
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map(a=>a[0])),
    vals: Object.freeze(eolAry.map(a=>a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.reduce((o,a)=>{o.name=a[0]; o.code=a[1]; o.count=a[2]; return o;}, {})),
});
// 外部公開
export class EolValueError extends Error {constructor(msg) {this.name='EolValueError';}}
export class EolInferError extends Error {constructor(msg) {this.name='EolInferError';}}
export class Eol {
    static {
        for (let [name, code, count] of EoL.arys) {
            Object.defineProperty(this, name, { get() {return code} });
        }
    }
    /*
    static get LF() {return EoL.LF}
    static get CR() {return EoL.CR}
    static get CRLF() {return EoL.CRLF}
    static get NEL() {return EoL.NEL}
    static get LS() {return EoL.LS}
    */
    /*
    static get LF() {return EoL.vals[0]}
    static get CRLF() {return EoL.vals[1]}
    static get CR() {return EoL.vals[2]}
    static get NEL() {return EoL.vals[3]}
    static get LS() {return EoL.vals[4]}

    */
//    static #cands = [EoL.LF, EoL.CR, EoL.CRLF, EoL.NEL, EoL.LS];
//    static #cands = EoL.vals;
//    static get cands() {return this.#cands}
    static get raw() {return EoL}
    static #excludes = [EoL.CR, EoL.NEL, EoL.LS]; // 改行コード候補から外す（仮にstring内に含まれていてもString.Textの改行コード用途には使わないと決まっているもの。例えばANSIエスケープシーケンスなり特定のバイナリ形式なりを表現するものに使われるものと判断して改行コード用途でないとする。LFはここに含められないものとする。
    static get excludes() {return this.#excludes}

    static groupBy(str) { return EoL.objs.reduce((o,l)=>{o[l.name]=l.count(str); return o;}, {}); }
//    static groupBy(str) { return eolAry.reduce((o,a)=>{o[a[0]]=a[2](str); return o;}, {}); }
    /*
    static groupBy(str) { return {
        LF: (text.match(/(?<!\/r)\/n/g) || []).length,
        CR: (text.match(/\/r(?!\/n)/g) || []).length,
        CRLF: (text.match(/\/r\/n/g) || []).length,
        NEL: (text.match(/\u0085/g) || []).length,
        LS: (text.match(/\u2028/g) || []).length,
    } }
    static toNamedAry(str, excludes=Eol.excludes) {
        return Object.entries(this.groupBy(str)).reduce((o,a)=>{
            o.name = a[0];
            o.count = a[1];
            return o;
        }, {});
    }
    static filterdBy(str, excludes=Eol.excludes) {
        return this.toNamedAry(str, excludes).filter(o=>!excludes.includes(Eol[o.name]));
    }
    */
    static filterdBy(str, excludes=Eol.excludes) {
        return EoL.objs.filter(o=>!excludes.includes(EoL[o.name]));
    }
    static sortedBy(str, excludes=Eol.excludes) {
        return this.filterdBy(str, excludes).sort((a,b)=>b.count-a.count);
    }
    static getMost(str, excludes=Eol.excludes) {return this.sortedBy(str, excludes)[0];}
    // excludes: 仮に含まれていてもString.Text改行コードの用途には使わないと決まっているDemiEol（LFはここに含められないものとする）
    static infer(str, ...excludes=Eol.excludes) {// -> String.(Line|Text|DemiText|Unknown)
        const sorted = this.sortedBy(str, excludes);
        if (0===sorted[0].count) {return String.Line} // Line
        else if (sorted[0].count > sorted[1].count) { // Text
            const code = this[sorted[0].name];
            return String[`${(EoL.LF===code ? '' : 'Demi')Text}`;
        }
        else {return String.Unknown}
    }
    #excludes;
    constructor(excludes=Eol.excludes) { this.excludes = excludes; }
    get excludes() {return this.#excludes}
    set excludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        if (!v.every(x=>EoL.vals.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。${EoL.keys}のいずれかであるべきです。`)}
        if (EoL.vals.length <= v.length) {throw new EolValueError(`excludesの要素数が多すぎます。${EoL.keys}の全てを入れることはできません。`)}
        this.#excludes = v;
    }

    /*
    set excludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        if (!v.every(x=>this.#cands.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。LF,CR,CRLF,NEL,LSのいずれかであるべきです。`)}
        if (Eol.cands.length <= v.length) {throw new EolValueError(`excludesの要素数が多すぎます。LF,CR,CRLF,NEL,LSの全てを入れることはできません。`)}
        this.#excludes = v;
    }
    */
    groupBy(str) { return Eol.groupBy(str) }
    toNamedAry(str) { return Eol.toNamedAry(str, this.#excludes) }
    filterdBy(str) { return Eol.filterdBy(str, this.#excludes); }
    sortedBy(str, excludes=Eol.excludes) { return Eol.sortedBy(str, this.#excludes); }
    getMost(str, excludes=Eol.excludes) { return Eol.sortedBy(str, this.#excludes);}
    // excludes: 仮に含まれていてもString.Text改行コードの用途には使わないと決まっているDemiEol（LFはここに含められないものとする）
    infer(str, ...excludes=Eol.excludes) { return Eol.infer(str, this.#excludes); }
}
