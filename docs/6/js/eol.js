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
    named: Object.freeze(eolAry.reduce((o,a)=>{o[a[0]]=a[1]; return o;}, {})),
});
// 外部公開
export class EolValueError extends Error {constructor(msg) {this.name='EolValueError';}}
export class EolInferError extends Error {constructor(msg) {this.name='EolInferError';}}
export class EolType {
    constructor(code) {this._={code}}
    get code() {return this._.code}
}
class Line extends EolType { constructor() {super('')} }
class Text extends EolType { constructor() {super(EoL.named.LF)} }
class DemiText extends EolType { constructor(v) {super(v)} }
class MixedText extends EolType { constructor(ary) {super(ary)} }
EolType.Line = Line;
EolType.Text = Text;
EolType.DemiText = DemiText;
EolType.MixedText = MixedText;
export class Eol {
    static {
        for (let [name, code, count] of EoL.arys) {
            Object.defineProperty(this, name, { get() {return code} });
        }
    }
    static #defaultInstance = null;
    static get defaultInstance() { return (this.#defaultInstance ??= new Eol()) }
    static get raw() {return EoL}
    static #excludes = [Eol.CR, Eol.NEL, Eol.LS]; // 改行コード候補から外す（仮にstring内に含まれていてもString.Textの改行コード用途には使わないと決まっているもの。例えばANSIエスケープシーケンスなり特定のバイナリ形式なりを表現するものに使われるものと判断して改行コード用途でないとする。LFはここに含められないものとする。
    static get excludes() {return this.#excludes}

    /*
    static count(str, excludes=Eol.excludes) {
        return EoL.objs.reduce((O,o)=>{O[o.name]=o.count(str); return O;}, {});
    }
    static filterdBy(str, excludes=Eol.excludes) {
        return EoL.objs.filter(o=>!excludes.includes(EoL[o.name])).reduce((O,o)=>{O[o.name]=o.count(str); return O;}, {});
        return this.count(str).filter(o=>!excludes.includes(EoL[o.name]));
        //return EoL.objs.filter(o=>!excludes.includes(EoL[o.name]));
    }
    */
    static filterdBy(str, excludes=Eol.excludes) {
        return EoL.objs.filter(o=>!excludes.includes(EoL[o.name]));
    }
    static count(str, excludes=Eol.excludes) {
        //return this.filterdBy(str, excludes).reduce((O,o)=>{O[o.name]=o.count(str); return O;}, {});
        return this.filterdBy(str, excludes).reduce((a,o)=>{a.push({name:o.name, code:o.code, num:o.count(str)}); return a;}, []);
    }
    static sortedBy(str, excludes=Eol.excludes) {
        //return this.filterdBy(str, excludes).sort((a,b)=>b.count-a.count);
        return this.count(str, excludes).sort((a,b)=>b.num-a.num);
    }
    //static getMost(str, excludes=Eol.excludes) {return this.sortedBy(str, excludes)[0];}
    static getMost(str, excludes=Eol.excludes) {return this.sortedBy(str, excludes)[0];}
    static infer(str, ...excludes=Eol.excludes) {// -> String.(Line|Text|DemiText|Unknown)
        const sorted = this.sortedBy(str, excludes);
        const included = sorted.filter(o=>0<o.num);
        if (0===included.length) {return new EolType.Line()} // Line
        else if (1===included.length) {return new EolType[`${'LF'===included[0].name ? '' : 'Demi'}Text`](included[0].code);}
        else {return EolType.MixedText(sorted.filter(o=>0<o.num).map(o=>o.code))}
    }
    /*
    static infer(str, ...excludes=Eol.excludes) {// -> String.(Line|Text|DemiText|Unknown)
        const sorted = this.sortedBy(str, excludes);
        if (0===sorted[0].num) {return new EolType.Line()} // Line
        else if (1===sorted.length || (1 < sorted.length && (sorted[0].num > sorted[1].num))) { // Text
            return new EolType[`${'LF'===sorted[0].name ? '' : 'Demi'}Text`](sorted[0].code);
        }
        else {return EolType.MixedText(sorted.filter(o=>0<o.num).map(o=>o.code))}
    }
    */
    /*
    static infer(str, ...excludes=Eol.excludes) {// -> String.(Line|Text|DemiText|Unknown)
        const sorted = this.sortedBy(str, excludes);
        if (0===sorted[0].count) {return String.Line} // Line
        else if (sorted[0].count > sorted[1].count) { // Text
            const code = this[sorted[0].name];
            return String[`${(EoL.LF===code ? '' : 'Demi')Text}`;
        }
        else {return String.Unknown}
    }
    static #type(mostCode, count) { return {
        type: 0===count ? 'line' : Eol.LF===mostCode ? 'text' : 'unknown',
        code: code,
    } }
    */
    #excludes;
    constructor(excludes=Eol.excludes) { this.#setExcludes(excludes); }
    get excludes() {return this.#excludes}
    #setExcludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        if (!v.every(x=>EoL.vals.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。${EoL.keys}のいずれかであるべきです。`)}
        if (EoL.vals.length <= v.length) {throw new EolValueError(`excludesの要素数が多すぎます。${EoL.keys}の全てを入れることはできません。`)}
        this.#excludes = v;
    }
    filterdBy(str) { return Eol.filterdBy(str, this.#excludes); }
    sortedBy(str) { return Eol.sortedBy(str, this.#excludes); }
    getMost(str) { return Eol.sortedBy(str, this.#excludes);}
    infer(str) { return Eol.infer(str, this.#excludes); }
}
