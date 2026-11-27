export class EolValueError extends Error {constructor(msg) {this.name='EolValueError';}}
export class EolInferError extends Error {constructor(msg) {this.name='EolInferError';}}
export class Eol {
    static #LF = '\n';
    static #CR = '\r';
    static #CRLF = '\r\n';
    static #NEL = '\u0085';
    static #LS = '\u2028';
    static get LF() {return this.#LF}
    static get CR() {return this.#CR}
    static get CRLF() {return this.#CRLF}
    static get NEL() {return this.#NEL}
    static get LS() {return this.#LS}
    static #cands = [Eol.LF, Eol.CR, Eol.CRLF, Eol.NEL, Eol.LS];
    static #excludes = [Eol.CR, Eol.NEL, Eol.LS]; // 改行コード候補から外す（仮にstring内に含まれていてもString.Textの改行コード用途には使わないと決まっているもの。例えばANSIエスケープシーケンスなり特定のバイナリ形式なりを表現するものに使われるものと判断して改行コード用途でないとする。LFはここに含められないものとする。
    static get excludes() {return this.#excludes}
    static set excludes(v) {
        if (!(Array.isArray(v) && v.every(x=>'string'===typeof x))) {throw TypeError(`excludesにセットする値は配列でありその要素は全てStringであるべきです。:v=${v}`)}
        if (!v.every(x=>this.#cands.includes(x))) {throw new EolValueError(`excludesの要素に少なくとも１つ以上の不正値があります。LF,CR,CRLF,NEL,LSのいずれかであるべきです。`)}
        this.#excludes = v;
    }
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
            return String[`${(Eol.LF===code ? '' : 'Demi')Text}`;
        }
        else {return String.Unknown}
    }
}
