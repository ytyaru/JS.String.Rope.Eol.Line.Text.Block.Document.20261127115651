/* Eol
 * End of Line.
 * 文字列の規格。改行コードを統一するための基底クラス。
 */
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
    static #defaultInstance = null;
    static get defaultInstance() { return (this.#defaultInstance ??= new Eol()) }
    static get raw() {return EoL}
    static #excludes = [EoL.CR, EoL.NEL, EoL.LS]; // 改行コード候補から外す（仮にstring内に含まれていてもString.Textの改行コード用途には使わないと決まっているもの。例えばANSIエスケープシーケンスなり特定のバイナリ形式なりを表現するものに使われるものと判断して改行コード用途でないとする。LFはここに含められないものとする。
    static get excludes() {return this.#excludes}

//    static groupBy(str) { return EoL.objs.reduce((o,l)=>{o[l.name]=l.count(str); return o;}, {}); }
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
//    groupBy(str) { return Eol.groupBy(str) }
//    toNamedAry(str) { return Eol.toNamedAry(str, this.#excludes) }
    filterdBy(str) { return Eol.filterdBy(str, this.#excludes); }
    sortedBy(str, excludes=Eol.excludes) { return Eol.sortedBy(str, this.#excludes); }
    getMost(str, excludes=Eol.excludes) { return Eol.sortedBy(str, this.#excludes);}
    // excludes: 仮に含まれていてもString.Text改行コードの用途には使わないと決まっているDemiEol（LFはここに含められないものとする）
    infer(str, ...excludes=Eol.excludes) { return Eol.infer(str, this.#excludes); }
}
