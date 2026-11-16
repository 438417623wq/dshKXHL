/**
 * 老 WebView 兼容层（由 connector 注入到上游 HTML 的开头）。
 *
 * ## 为什么需要它
 *
 * DSH 的 Web 前端是按现代 Chromium 打包的，boot 阶段就用到了
 * `Promise.withResolvers`（Chrome 119+）与 `AbortSignal.any`（Chrome 116+）。
 * 而国内 ROM 上「Android System WebView」常年停在很旧的版本（实测台机器是
 * 104.0.5112.97，且系统里 Chrome 137 并不在 WebView 提供者候选表中，换不了）。
 * 结果是：页面能打开、DOM 能渲染、但 boot 抛异常 → 实时通道永远起不来，
 * 手机端表现为「界面在、工作区空、一直重新连接中」。
 *
 * 这类问题不该让用户去升级系统组件，也不该指望上游为老内核降级 ——
 * 由「远程接入层」在回源 HTML 里补一层 shim 是最小代价的修法：
 *
 *   · 只在缺失时定义（feature-detect），现代浏览器上等于空操作；
 *   · 同源外部脚本，不需要动 CSP（本服务不改上游的安全策略）；
 *   · 注入点在 `<head>` 之后、所有业务脚本之前，模块脚本还是 deferred，
 *     所以一定先于它们执行。
 *
 * 覆盖范围是 Chrome 104 → 137 之间新增的常用 API。新增条目必须有防御：
 * 这里任何一行抛错都会连带炸掉整页，宁可保守。
 *
 * @module dsh-remote-link/compat
 */

/** 供 connector 注入的兼容脚本正文（普通 script，非 module）。 */
export const COMPAT_SCRIPT = String.raw`(function(){
  'use strict';
  var g = typeof globalThis !== 'undefined' ? globalThis : self;

  /* ── Promise.withResolvers（Chrome 119+） ─────────────────────────── */
  if (typeof Promise.withResolvers !== 'function') {
    Promise.withResolvers = function () {
      var resolve, reject;
      var promise = new Promise(function (res, rej) { resolve = res; reject = rej; });
      return { promise: promise, resolve: resolve, reject: reject };
    };
  }

  /* ── Promise.try（Chrome 128+） ──────────────────────────────────── */
  if (typeof Promise.try !== 'function') {
    Promise.try = function (fn) {
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function (resolve) { resolve(fn.apply(null, args)); });
    };
  }

  /* ── AbortSignal.any / .timeout（116+ / 103+） ──────────────────── */
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any !== 'function') {
    AbortSignal.any = function (signals) {
      var controller = new AbortController();
      var list = Array.prototype.slice.call(signals || []);
      function abort(reason) {
        if (!controller.signal.aborted) controller.abort(reason);
        list.forEach(function (s) { try { s.removeEventListener('abort', onAbort); } catch (e) {} });
      }
      function onAbort(e) { abort(e && e.target ? e.target.reason : undefined); }
      for (var i = 0; i < list.length; i++) {
        var sig = list[i];
        if (!sig) continue;
        if (sig.aborted) { abort(sig.reason); return controller.signal; }
        sig.addEventListener('abort', onAbort);
      }
      return controller.signal;
    };
  }
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout !== 'function') {
    AbortSignal.timeout = function (ms) {
      var controller = new AbortController();
      setTimeout(function () {
        if (!controller.signal.aborted) {
          var err = new Error('signal timed out');
          err.name = 'TimeoutError';
          controller.abort(err);
        }
      }, ms);
      return controller.signal;
    };
  }

  /* ── 不可变数组方法（Chrome 110+） ───────────────────────────────── */
  var arrayShims = {
    toSorted: function (compareFn) { return Array.prototype.slice.call(this).sort(compareFn); },
    toReversed: function () { return Array.prototype.slice.call(this).reverse(); },
    toSpliced: function (start, deleteCount) {
      var copy = Array.prototype.slice.call(this);
      var rest = Array.prototype.slice.call(arguments, 2);
      copy.splice.apply(copy, [start, deleteCount].concat(rest));
      return copy;
    },
    with: function (index, value) {
      var copy = Array.prototype.slice.call(this);
      var i = index < 0 ? copy.length + index : index;
      if (i < 0 || i >= copy.length) throw new RangeError('Invalid index');
      copy[i] = value;
      return copy;
    },
  };
  Object.keys(arrayShims).forEach(function (name) {
    if (typeof Array.prototype[name] !== 'function') {
      Object.defineProperty(Array.prototype, name, {
        value: arrayShims[name], writable: true, configurable: true, enumerable: false,
      });
    }
  });

  /* ── Object.groupBy / Map.groupBy（Chrome 117+） ────────────────── */
  if (typeof Object.groupBy !== 'function') {
    Object.groupBy = function (items, fn) {
      var out = {};
      var i = 0;
      for (var item of items) {
        var key = typeof fn === 'function' ? fn(item, i++) : item[fn];
        if (!Object.prototype.hasOwnProperty.call(out, key)) {
          Object.defineProperty(out, key, { value: [], writable: true, enumerable: true, configurable: true });
        }
        out[key].push(item);
      }
      return out;
    };
  }
  if (typeof Map.groupBy !== 'function') {
    Map.groupBy = function (items, fn) {
      var out = new Map();
      var i = 0;
      for (var item of items) {
        var key = typeof fn === 'function' ? fn(item, i++) : item[fn];
        if (!out.has(key)) out.set(key, []);
        out.get(key).push(item);
      }
      return out;
    };
  }

  /* ── Array.fromAsync（Chrome 121+） ─────────────────────────────── */
  if (typeof Array.fromAsync !== 'function') {
    Array.fromAsync = function (items, mapFn) {
      return (async function () {
        var out = [];
        var i = 0;
        for await (var item of items) {
          out.push(mapFn ? await mapFn(item, i++) : item);
        }
        return out;
      })();
    };
  }

  /* ── Set 集合运算（Chrome 122+） ────────────────────────────────── */
  var setShims = {
    union: function (other) {
      var out = new Set(this);
      for (var v of other) out.add(v);
      return out;
    },
    intersection: function (other) {
      var out = new Set();
      for (var v of this) if (other.has(v)) out.add(v);
      return out;
    },
    difference: function (other) {
      var out = new Set();
      for (var v of this) if (!other.has(v)) out.add(v);
      return out;
    },
    symmetricDifference: function (other) {
      var out = new Set();
      for (var v of this) if (!other.has(v)) out.add(v);
      for (var w of other) if (!this.has(w)) out.add(w);
      return out;
    },
    isSubsetOf: function (other) { for (var v of this) if (!other.has(v)) return false; return true; },
    isSupersetOf: function (other) { for (var v of other) if (!this.has(v)) return false; return true; },
    isDisjointFrom: function (other) { for (var v of this) if (other.has(v)) return false; return true; },
  };
  Object.keys(setShims).forEach(function (name) {
    if (typeof Set.prototype[name] !== 'function') {
      Object.defineProperty(Set.prototype, name, {
        value: setShims[name], writable: true, configurable: true, enumerable: false,
      });
    }
  });

  /* ── URL.canParse / URL.parse（Chrome 120+） ────────────────────── */
  if (typeof URL.canParse !== 'function') {
    URL.canParse = function (input, base) {
      try { new URL(input, base); return true; } catch (e) { return false; }
    };
  }
  if (typeof URL.parse !== 'function') {
    URL.parse = function (input, base) {
      try { return new URL(input, base); } catch (e) { return null; }
    };
  }

  /* ── 字符串 well-formed（Chrome 111+） ──────────────────────────── */
  if (typeof String.prototype.isWellFormed !== 'function') {
    Object.defineProperty(String.prototype, 'isWellFormed', {
      value: function () { return !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(String(this)); },
      writable: true, configurable: true, enumerable: false,
    });
  }
  if (typeof String.prototype.toWellFormed !== 'function') {
    Object.defineProperty(String.prototype, 'toWellFormed', {
      value: function () { return String(this).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])([\uDC00-\uDFFF])/g, function (m, pre) { return pre ? pre + '\uFFFD' : '\uFFFD'; }); },
      writable: true, configurable: true, enumerable: false,
    });
  }

  /* ── Iterator helpers（Chrome 122+） ─────────────────────────────
   * 客户端只在少数流式处理里用到，补齐最常用的几个即可。
   * 注意必须挂在 %IteratorPrototype% 上，数组迭代器才会继承到。
   */
  try {
    var iteratorProto = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
    if (iteratorProto && typeof iteratorProto.map !== 'function') {
      // 唯一哨兵：表示「这一项被 filter/take/drop 吃掉」，不能用 undefined ——
      // 元素值本身就是 undefined 时会被误判成跳过，序列就静默少项。
      var SKIP = { skip: true };
      var wrap = function (src, step) {
        var it = {
          next: function () {
            for (;;) {
              var cur = src.next();
              if (cur.done) return cur;
              var out = step(cur.value);
              if (out !== SKIP) return { value: out, done: false };
            }
          },
          return: function (v) {
            if (typeof src.return === 'function') src.return(v);
            return { value: v, done: true };
          },
        };
        it[Symbol.iterator] = function () { return this; };
        return it;
      };
      var helpers = {
        map: function (fn) { return wrap(this, function (v) { return fn(v); }); },
        filter: function (fn) { return wrap(this, function (v) { return fn(v) ? v : SKIP; }); },
        take: function (limit) {
          var n = 0;
          return wrap(this, function (v) { return n++ < limit ? v : SKIP; });
        },
        drop: function (skip) {
          var dropped = 0;
          return wrap(this, function (v) { return dropped++ < skip ? SKIP : v; });
        },
        flatMap: function (fn) {
          var inner = null;
          return wrap(this, function (v) {
            if (!inner) inner = fn(v)[Symbol.iterator]();
            for (;;) {
              var cur = inner.next();
              if (!cur.done) return cur.value;
              inner = null;
              return SKIP;
            }
          });
        },
        toArray: function () {
          var out = [];
          for (var cur = this.next(); !cur.done; cur = this.next()) out.push(cur.value);
          return out;
        },
        forEach: function (fn) {
          for (var cur = this.next(); !cur.done; cur = this.next()) fn(cur.value);
        },
        some: function (fn) {
          for (var cur = this.next(); !cur.done; cur = this.next()) if (fn(cur.value)) return true;
          return false;
        },
        every: function (fn) {
          for (var cur = this.next(); !cur.done; cur = this.next()) if (!fn(cur.value)) return false;
          return true;
        },
        find: function (fn) {
          for (var cur = this.next(); !cur.done; cur = this.next()) if (fn(cur.value)) return cur.value;
          return undefined;
        },
        reduce: function (fn, initial) {
          var acc = initial;
          var started = arguments.length > 1;
          for (var cur = this.next(); !cur.done; cur = this.next()) {
            acc = started ? fn(acc, cur.value) : cur.value;
            started = true;
          }
          return acc;
        },
      };
      Object.keys(helpers).forEach(function (name) {
        Object.defineProperty(iteratorProto, name, {
          value: helpers[name], writable: true, configurable: true, enumerable: false,
        });
      });
    }
  } catch (e) { /* 迭代器辅助属于锦上添花，失败不影响主流程 */ }
})();`

/** 注入到 HTML 里的 script 标签（同源路径，见 connector 的路由）。 */
export const COMPAT_TAG = '<script src="/__dshrl_compat.js"></script>'

/** 兼容脚本的对外路径。 */
export const COMPAT_PATH = '/__dshrl_compat.js'
