const hasDup = a => a.length===new Set(a).size;
export class Col {
    #ids;
    constructor(ids) {// [id以外のdata列名,...]
        if (!(Array.isArray(ids) && ids.every(id=>'string'===typeof id))) {throw new TypeError(`idsは文字列配列であるべきです。`)}
        if (hasDup(ids)) {throw new TypeError(`idsの要素値は重複のない値であるべきです。`)}
        this.#ids = Object.freeze(ids);
    }
    get ids() {return this.#ids}
    get len() {return this.#ids.length}
    has(id) {return this.#ids.includes(id)}
    gets(reg) {return this.#ids.filter(id=>id.test(reg))}
}
export class Table {
    #col; #rows;
    constructor(ids, rows, hasIdCol=true) {
//    constructor(col, rows, hasIdCol=true) {
//        if (!(col instanceof Col)) {throw new TypeError(`colはColインスタンスであるべきです。`)}
        if (!(Array.isArray(rows) && rows.every(r=>Array.isArray(r) && col.len===r.length))) {throw new TypeError(`rowsは行列の二次元配列であるべきです。列配列の要素数はcolと同数であるべきです。`)}
        if (hasIdCol && hasDup(rows.map(r=>r[0]))) {throw new TypeError(`rowsの列配列の最初の要素は重複のない値であるべきです。`)}
        //this.#col = col;
        this.#col = new Col(ids);
        this.#rows = Object.freeze(rows.map(r=>Object.freeze(r)));
    }
    get col() {return this.#col}
    get rows() {return this.#rows}
    get(id) {return this.#rows.filter(r=>r[0]===id)}
    gets(reg) {return this.#rows.filter(r=>r[0].test(reg))}
}

