const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const tryS = s => {if('string'!==typeof s){throw new TypeError(`sはString値であるべきです。`)}}
export class EolError extends Error {constructor(m){super(m);this.name='EolError';}}
export class EolStateError extends EolError {constructor(m){super(m);this.name='EolStateError';}}
export class EolHandleError extends EolError {constructor(m){super(m);this.name='EolHandleError';}}
export class EolDiffHandleError extends EolHandleError {constructor(m){super(m);this.name='EolDiffHandleError';}}
export class EolDiffHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolDiffHandleThrowError';}}
export class EolMixHandleThrowError extends EolDiffHandleError {constructor(m){super(m);this.name='EolMixHandleThrowError';}}
export class Eol {
    static #codes = fixed([
        ['unix', '\n', /(?<!\r)\n/g, '(?<!\\r)\\n'],
        ['win', '\r\n', /\r\n/g, '\\r\\n'],
    ]);
    static get(id) {return this.#codes.find(a=>a[0]===id)}
    static has(id) {return !!this.get(id)}
    static getCode(id) {return this.get(id)?.[1]}
    static getReg(id) {return this.get(id)?.[2]}
    static getRegStr(id) {return this.get(id)?.[3]}
    static #unix;
    static #win;
    static get unix() {return (this.#unix ??= new this(this.#codes[0][0]))};
    static get win() {return (this.#win ??= new this(this.#codes[1][0]))};
    #id; #code; #reg; #regStr;
    constructor(id) {
        if(!Eol.#codes.find(a=>a[0]===id)){throw new EolError(`id不正値。`)}
        const r = Eol.#codes.find(a=>a[0]===id);
        this.#id = id;
        this.#code = r[1];
        this.#reg = r[2];
        this.#regStr = r[3];
    }
    get id() {return this.#id}
    get code() {return this.#code}
    get reg() {return this.#reg}
    get regStr() {return this.#regStr}
    count(s) {tryS(s); return (s.match(this.#reg) || []).length}
    get diff() {return this===Eol.win ? Eol.unix : Eol.win};
}
export class EolState {
    static #ids = Object.freeze('empty blank line text.mix text.unify.unix text.unify.win'.split(' '));
    static #empty = null;
    static #blank = null;
    static #line = null;
    static #mix = null;
    static #unix = null;
    static #win = null;
    static get empty() {return (this.#empty ??= new this(this.#ids[0]))}
    static get blank() {return (this.#blank ??= new this(this.#ids[1]))}
    static get line() {return (this.#line ??= new this(this.#ids[2]))}
    static get mix() {return (this.#mix ??= new this(this.#ids[3]))}
    static get unix() {return (this.#unix ??= new this(this.#ids[4]))}
    static get win() {return (this.#win ??= new this(this.#ids[5]))}
    static get text() {return [this.mix, this.unix, this.win]}
    static get unify() {return [this.unix, this.win]}
    #id;
    constructor(id) {if(!EolState.#ids.includes(id)){throw new EolStateError(`id不正値。`)} this.#id=id;}
    get id() {return this.#id}
    get leaf() {return this.#id.split('.').at(-1)}
    get isNone() {return EolState.#ids.slice(0,2).some(x=>x===this.#id)}
    get isEmpty() {return this.#id===EolState.#ids[0]}
    get isBlank() {return this.#id===EolState.#ids[1]}
    get isHas() {return !this.isNone} // line or text = not none
    get isLine() {return this.#id==='line'}
    get isText() {return /^text/.test(this.#id)}
    get isMix() {return this.#id==='text.mix'}
    get isUnify() {return /^text\.unify\./.test(this.#id)}
    get isUnix() {return this.#id==='text.unify.unix'}
    get isWin() {return this.#id==='text.unify.win'}
}
export const inspect = (str) => {
    tryS(str);
    if (0===str.length) return EolState.empty;
    if (/^[\s\p{C}]+$/u.test(str)) return EolState.blank;
    const totals = EolState.unify.map(s=>[s.leaf, Eol[s.leaf].count(str)]).sort((a,b)=>b[1]-a[1]);
    const kindNum = totals.filter(t=>0<t[1]).length;
    return EolState[0===kindNum ? 'line' : 1 < kindNum ? 'mix' : totals[0][0]];
}
Object.defineProperty(Eol, 'inspect', {value:inspect});
export class EolHandle {
    static #HandleTypes = [EolDiffUnifyHandle, EolDiffThrowHandle, EolMixIgnoreHandle, EolMixUnifyHandle, EolMixThrowHandle];
    static get all() {return this.#HandleTypes}
    //static has(t) {return EolDiffHandle.has(t) || EolMixHandle.has(t)}
    static has(t) {return this.all.includes(t)}
    #expected; #actual; #method;
    constructor(expected, actual, method) {
        if (!(expected instanceof Eol)) {throw new TypeError(`expected は Eol インスタンスであるべきです。`)}
        if (!(actual instanceof EolState)) {throw new TypeError(`actual は EolState インスタンスであるべきです。`)}
        if ('function'!==typeof method) {throw new TypeError(`metho は function であるべきです。:${method}`)}
        this.#expected = expected;
        this.#actual = actual;
        this.#method = method;
    }
    handle(s) {return this.#method(this.#expected, this.#actual, s)}
    get expected() {return this.#expected}
    get actual() {return this.#actual}
}
/*
export class EolDiffHandle extends EolHandle {
    static #unify(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    static #throw(expected, actual, s) {
        console.log('#throw:', { expectedId: expected.id, actualId: actual.id, actualLeaf: actual.leaf, isUnify: actual.isUnify });
        if(actual.isUnify && expected.id!==actual.leaf){throw new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
        return s;
    }
    static #UNIFY;
    static #THROW;
    static getUnify(expected, actual) {return new EolDiffHandle(expected, actual, this.#unify.bind(this))}
    static getThrow(expected, actual) {return new EolDiffHandle(expected, actual, this.#throw.bind(this))}
    constructor(expected, actual, method) {super(expected, actual, method)}
}
*/
export class EolDiffHandle extends EolHandle {
    static #types = [EolDiffUnifyHandle, EolDiffThrowHandle];
    static has(t) {return this.#types.some(T=>T===t)}
    constructor(expected, actual, method) {super(expected, actual, method)}
}
export class EolDiffUnifyHandle extends EolDiffHandle {
    static #method(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    constructor(expected, actual) {super(expected, actual, EolDiffUnifyHandle.#method.bind(EolDiffUnifyHandle))}
}
export class EolDiffThrowHandle extends EolDiffHandle {
    static #method(expected, actual, s) {
        if(actual.isUnify && expected.id!==actual.leaf){throw new EolDiffHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
        return s;
    }
    constructor(expected, actual) {super(expected, actual, EolDiffThrowHandle.#method.bind(EolDiffThrowHandle))}
}
/*
export class EolMixHandle extends EolHandle {
    static #ignore(expected, actual, s) {return s}
    static #unify(expected, actual, s) {return s.replaceAll(expected.reg, expected.code)}
    static #throw() {throw new EolMixHandleThrowError(`改行コードが混在しています。統一してください。`)}
    static #IGNORE;
    static #UNIFY;
    static #THROW;
    static getIgnore(expected, actual) {return new EolMixHandle(expected, actual, this.#ignore.bind(this))}
    static getUnify(expected, actual) {return new EolMixHandle(expected, actual, this.#unify.bind(this))}
    static getThrow(expected, actual) {return new EolMixHandle(expected, actual, this.#throw.bind(this))}
    #method;
    constructor(expected, actual, method) {super(expected, actual, method);}
}
*/
export class EolMixHandle extends EolHandle {
    static #types = [EolMixIgnoreHandle, EolMixUnifyHandle, EolMixThrowHandle];
    static has(t) {return this.#types.some(T=>T===t)}
    constructor(expected, actual, method) {super(expected, actual, method);}
}
export class EolMixIgnoreHandle extends EolMixHandle {
    static #method(expected, actual, s) {return s}
    constructor(expected, actual) {super(expected, actual, EolMixIgnoreHandle.#method.bind(EolMixIgnoreHandle))}
}
export class EolMixUnifyHandle extends EolMixHandle {
    static #method(expected, actual, s) {return s.replaceAll(Eol[actual.leaf].reg, expected.code)}
    constructor(expected, actual) {super(expected, actual, EolMixUnifyHandle.#method.bind(EolMixUnifyHandle))}
}
export class EolMixThrowHandle extends EolMixHandle {
    static #method(expected, actual, s) {
        if(actual.isMix){throw new EolMixHandleThrowError(`期待する改行コードでない別の改行コードで統一されています。`)}
        return s;
    }
    constructor(expected, actual) {super(expected, actual, EolMixThrowHandle.#method.bind(EolMixThrowHandle))}
}
Object.defineProperty(EolDiffHandle, 'Unify', {get(){return EolDiffUnifyHandle}});
Object.defineProperty(EolDiffHandle, 'Throw', {get(){return EolDiffThrowHandle}});
Object.defineProperty(EolMixHandle, 'Ignore', {get(){return EolMixIgnoreHandle}});
Object.defineProperty(EolMixHandle, 'Unify', {get(){return EolMixUnifyHandle}});
Object.defineProperty(EolMixHandle, 'Throw', {get(){return EolMixThrowHandle}});
Object.defineProperty(EolHandle, 'Diff', {get(){return EolDiffHandle}});
Object.defineProperty(EolHandle, 'Mix', {get(){return EolMixHandle}});
/*
export class EolExpected {
    static #expecteds = Object.freeze('diff.unify diff.throw mix.ignore mix.unify mix.throw'.split(' '));
    static get expecteds() {return EolExpected.#expecteds}
    static get() {return this.#expecteds}
    static has(id) {return this.#expecteds.includes(id)}
    static get Diff() {return EolDiffExpected}
    static get Mix() {return EolMixExpected}
}
export class EolDiffExpected extends EolExpected {
    static get unify() {return super.expecteds[0]}
    static get throw() {return super.expecteds[1]}
}
export class EolMixExpected extends EolExpected {
    static get ignore() {return super.expecteds[2]}
    static get unify() {return super.expecteds[3]}
    static get throw() {return super.expecteds[4]}
}
*/
const handleTypes = [EolDiffUnifyHandle];
const diffHandleTypes = [EolDiffUnifyHandle, EolDiffThrowHandle];
export class EolResolver {
//    static #HandleTypes = [EolDiffUnifyHandle, EolDiffThrowHandle, EolMixIgnoreHandle, EolMixUnifyHandle, EolMixThrowHandle];
//    static get HandleTypes() {return this.#HandleTypes}
//    static get Diff() {return EolDiffExpected}
//    static get Mix() {return EolMixExpected}
//    #eol; #expecteds; #handles; #state;
//    constructor(eol, ...expecteds) {
    #eol; #handleTypes; #handles; #state;
    constructor(eol, ...handleTypes) {
        if (!(eol instanceof Eol)) {throw new TypeError(`eol は Eol インスタンスであるべきです。`)}
//        if (!handleTypes.every(t=>EolHandle.has(t))) {throw new TypeError(`handleTypesは未指定または${EolResolver.HandleTypes.map(t=>t.name)}のいずれかであるべきです。`)}
        if (!!handleTypes.every(t=>EolHandle.has(t))) {throw new TypeError(`handleTypesは未指定または${EolHandle.all.map(t=>t.name)}のいずれかであるべきです。`)}
        if (2 < handleTypes.length) {throw new RangeError(`handleTypesはDiff系とMix系が1つずつ最大2つまでであるべきです。`)}
        //const diffNum = handleTypes.filter(e=>/^diff\./.test(e)).length;
        const diffNum = handleTypes.filter(t=>EolDiffHandle.has(t)).length;
        const mixNum = handleTypes.filter(t=>EolMixHandle.has(t)).length;
        console.log('diffNum:', diffNum);
        //if (0===diffNum) {handleTypes.push(EolExpected.Diff.throw)}
        //if (0===diffNum) {handleTypes.push(EolDiffThrowHandle)}
        if (0===diffNum) {handleTypes.push(EolHandle.Diff.Throw)}
        //if (1 < diffNum) {throw new RangeError(`expectednsに指定するDiff系は1つまでであるべきです。`)}
        if (1 < diffNum) {throw new RangeError(`handleTypesに指定するDiff系は1つまでであるべきです。`)}
        if (1 < mixNum) {throw new RangeError(`handleTypesに指定するMix系は1つまでであるべきです。`)}
        this.#eol = eol;
        this.#handleTypes = handleTypes;
    }
    resolve(s) {
        const state = Eol.inspect(s);
        //this.#handles = this.#expecteds.map(e=>this.#toHandle(e, state));
        this.#handles = this.#handleTypes.map(H=>new H(this.#eol, state));
        console.log('this.#handles:', this.#handles);
        return this.#handles.reduce((s,h)=>h.handle(s), s);
    }
    /*
    #toHandle(expected, state) {
        return expected===EolExpected.Diff.unify ? EolDiffHandle.getUnify(this.#eol, state)
             : expected===EolExpected.Diff.throw ? EolDiffHandle.getThrow(this.#eol, state)
             : expected===EolExpected.Mix.ignore ? EolMixHandle.getIgnore(this.#eol, state)
             : expected===EolExpected.Mix.unify ? EolMixHandle.getUnify(this.#eol, state)
             : expected===EolExpected.Mix.throw ? EolMixHandle.getThrow(this.#eol, state)
             : null;
    }
    */
}

