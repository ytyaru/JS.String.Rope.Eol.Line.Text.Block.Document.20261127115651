class Eol {// End of Line
    static #LF = '\n';
    static #CRLF = '\r\n';
    static get LF() {return this.#LF}
    static get CRLF() {return this.#CRLF}
    static #R = Object.freeze({
//        LF: /\r?\n/g,
        LF: /(?<!\r)\n/g,
        CRLF: /\r\n/g,
    });
    static get R() {return this.#R}
    static toUnix(s) {return s.replaceAll(this.#R.CRLF, this.#LF);}
    static toWin(s) {return s.replaceAll(this.#R.LF, this.#CRLF);}
    #eol;
    constructor(eol=Eol.LF) {
        if (![Eol.LF, Eol.CRLF].includes(eol)) {throw new Error(`eolはEol.LF|CRLFのいずれかのみ有効です。`)}
        this.#eol = eol;
    }
    get #name() {return this.#eol===Eol.LF ? 'LF' : 'CRLF';}
    get #diff() {return this.#eol===Eol.LF ? 'CRLF' : 'LF';}
    /*
    validate(s) {
        const hasTarget = s.search(Eol.#R[this.#name]) !== -1;
        const hasDiff = s.search(Eol.#R[this.#diff]) !== -1;
        if ( hasTarget &&  hasDiff) {throw new Error(`LFとCRLFが混在しています。`)}
        if (!hasTarget && !hasDiff) {throw new Error(`改行コードが存在しません。`)}
        if (!hasTarget &&  hasDiff) {throw new Error(`対象でない改行コードだけがあります。`)}
        return true;
    }
    */
    getState(s) {
        const hasTarget = s.search(Eol.#R[this.#name]) !== -1;
        const hasDiff = s.search(Eol.#R[this.#diff]) !== -1;
        return (hasTarget && hasDiff) ? 'mix' : (!hasTarget && !hasDiff) ? 'none' : (!hasTarget && hasDiff) ? 'diff' : 'target';
    }
    to(s) {return s.replaceAll(Eol.#R[this.#diff], this.#eol);}
}
