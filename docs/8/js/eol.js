/* Eol
 * End of Line.
 * 文字列の規格。改行コードを統一するための基底クラス。
 */
// 内部秘匿
const eolAry = Object.freeze([
    ['LF', '\n', (s) => (s.match(/(?<!\r)\n/g) || []).length],
    ['CRLF', '\r\n', (s) => (s.match(/\r\n/g) || []).length],
    ['CR', '\r', (s) => (s.match(/\r(?!\n)/g) || []).length],
    ['NEL', '\u0085', (s) => (s.match(/\u0085/g) || []).length],
    ['LS', '\u2028', (s) => (s.match(/\u2028/g) || []).length],
]);
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.map(([name, code, count]) => Object.freeze({ name, code, count }))),
    named: Object.freeze(eolAry.reduce((o, [name, code]) => { o[name] = code; return o; }, {})),
});
// 外部公開
export class EolValueError extends Error {constructor(msg) {super(msg); this.name='EolValueError';}}
export class EolInferError extends Error {constructor(msg) {super(msg); this.name='EolInferError';}}
export class EolType {
    constructor(code) {this._={code}}
    get code() {return this._.code}
}
class Line extends EolType { constructor() {super('')} }
class Text extends EolType { constructor() {super(EoL.named.LF)} }
class DemiText extends EolType {
    constructor(v) {super(v)}
    normalize(str) {return str.replaceAll(this.code, EoL.named.LF);}
}
class MixedText extends EolType {
    constructor(ary) {super(ary)}
    /*
    normalize(str) {
        const targets = this.code.filter((c) => c !== EoL.named.LF);
        // CRLF を CR より先に置換して二重改行化を防ぐ
        const ordered = [...targets].sort((a, b) => b.length - a.length);
        return ordered.reduce((s, c) => s.replaceAll(c, EoL.named.LF), str);
    }
    */
    normalize(str) {
        // CRLF を CR より先に置換して二重改行化を防ぐ。
        const targets = this.code.filter((c) => c !== EoL.named.LF).sort((a, b) => b.length - a.length);
        return targets.reduce((s, c) => s.replaceAll(c, EoL.named.LF), str);
    }
}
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
//    static #exCands = Object.freeze(EoL.vals.map(v=>v!==EoL.named.LF));
    static #exCands = Object.freeze({
//        keys: Object.freeze(EoL.keys.map(v=>v!=='LF')),
//        vals: Object.freeze(EoL.vals.map(v=>v!==EoL.named.LF)), 
        keys: Object.freeze(EoL.keys.filter(v => v !== 'LF')),
        vals: Object.freeze(EoL.vals.filter(v => v !== EoL.named.LF)),
    });
    static get excludeCands() {return this.#exCands}
    static #excludes = Object.freeze([EoL.named.CR, EoL.named.NEL, EoL.named.LS]);// 改行コード候補から外す（仮にstring内に含まれていてもString.Textの改行コード用途には使わないと決まっているもの。例えばANSIエスケープシーケンスなり特定のバイナリ形式なりを表現するものに使われるものと判断して改行コード用途でないとする。LFはここに含められないものとする。
//    static #excludes = [Eol.CR, Eol.NEL, Eol.LS]; 
    static get excludes() {return this.#excludes}

    /*
    static #validateExcludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        //if (this.#exCands.vals.length <= v.length) {throw new EolValueError(`excludesの要素数が多すぎます。${this.#exCands.keys}の全てまたは一部のみにしてください。`)}
        if (this.#exCands.vals.length < v.length) {throw new EolValueError(`excludesの要素数が多すぎます。${this.#exCands.keys}の全てまたは一部のみにしてください。`)}
        if (!v.every(x=>Eol.#exCands.vals.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。${Eol.#exCands.keys}のいずれかであるべきです。LF は excludes に含められません。`)}
    }
    */
    static #validateExcludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        if (this.#exCands.vals.length < v.length) {throw new EolValueError(`excludesの要素数が多すぎます。${this.#exCands.keys.length-1}個以下にしてください。値は${this.#exCands.keys}を任意に組合せたものにしてください。`)}
        if (this.#exCands.vals.length === v.length) {throw new EolValueError(`excludesの要素数が意味を成しません。この設定は改行コードがLFのみであり、それ以外は改行にしない設定になっています。しかし、それならEolやRopeを使用する意義がありません。その設定が正しく、世界が改行コードをLFに統一できたなら、今すぐEolの使用を辞めるべきです。設定が間違っているなら、まだ世界には改行コードとして異なるコードが使われているはず。そうでないコードを${Eol.keys}の中から選んでexcludesに指定してください。`)}
        if (v.length !== [...new Set(v)].length) {throw new EolValueError(`excludesの要素に重複があります。`)}
        if (!v.every(x=>Eol.#exCands.vals.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。${Eol.#exCands.keys}のいずれかであるべきです。LF は excludes に含められません。`)}
    }

    static filterdBy(str, excludes = Eol.excludes) {
        this.#validateExcludes(excludes);
        return EoL.objs.filter((o) => !excludes.includes(o.code));
    }
    static count(str, excludes = Eol.excludes) {
        return this.filterdBy(str, excludes).map((o) => ({
            name: o.name,
            code: o.code,
            num: o.count(str),
        }));
    }
    static sortedBy(str, excludes=Eol.excludes) {
        return this.count(str, excludes).sort((a,b)=>b.num-a.num);
    }
    static getMost(str, excludes=Eol.excludes) {return this.sortedBy(str, excludes)[0];}
    static infer(str, excludes=Eol.excludes) {// -> String.(Line|Text|DemiText|Unknown)
        const included = this.sortedBy(str, excludes).filter(o=>0<o.num);
        if (0===included.length) {return new EolType.Line()}
        else if (1===included.length) {return new EolType[`${'LF'===included[0].name ? '' : 'Demi'}Text`](included[0].code);}
        else {return new EolType.MixedText(included.map(o=>o.code))}
    }
    #excludes;
//    constructor(excludes=Eol.excludes) { this.#setExcludes(excludes); }
    constructor(excludes = Eol.excludes) {
        Eol.#validateExcludes(excludes);
        this.#excludes = Object.freeze([...excludes]);
    }
    get excludes() {return this.#excludes}
    filterdBy(str) { return Eol.filterdBy(str, this.#excludes); }
    sortedBy(str) { return Eol.sortedBy(str, this.#excludes); }
    getMost(str) { return Eol.getMost(str, this.#excludes);}
    infer(str) { return Eol.infer(str, this.#excludes); }
}
