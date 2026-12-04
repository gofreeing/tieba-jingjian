// ==UserScript==
// @name         贴吧精简-注入检测
// @namespace    tbjj-diagnose
// @version      1.0
// @description  只用来检查油猴脚本在 Safari 上到底有没有被注入、什么时候被注入
// @match        *://tieba.baidu.com/*
// @run-at       document-start
// @grant        unsafeWindow
// @grant        GM_info
// ==/UserScript==

(function () {
    var t0 = Date.now();
    var lines = [];

    function render() {
        var box = document.getElementById('tbjj-diag-box');
        if (!box) {
            if (!document.body && !document.documentElement) {
                return;
            }
            box = document.createElement('div');
            box.id = 'tbjj-diag-box';
            box.setAttribute('style', 'position:fixed !important;left:0 !important;top:0 !important;right:0 !important;z-index:2147483647 !important;background:#000 !important;color:#0f0 !important;font:11px/1.6 monospace !important;padding:8px !important;white-space:pre-wrap !important;word-break:break-all !important;');
            (document.body || document.documentElement).appendChild(box);
        }
        box.textContent = lines.join('\n');
    }

    function log(text) {
        lines.push(text);
        render();
    }

    function fmt(ms) {
        return (ms / 1000).toFixed(2) + 's';
    }

    log('① 脚本已注入  readyState=' + document.readyState + '  用时=' + fmt(Date.now() - t0));

    try {
        log('② unsafeWindow=' + (typeof unsafeWindow));
    } catch (e) {
        log('② unsafeWindow 访问异常: ' + e.message);
    }

    try {
        if (typeof GM_info !== 'undefined') {
            var handler = GM_info.scriptHandler || GM_info.script.handler || '?';
            log('③ 管理器=' + handler + '  版本=' + GM_info.script.version);
        } else {
            log('③ GM_info 不可用');
        }
    } catch (e) {
        log('③ GM_info 异常: ' + e.message);
    }

    try {
        if (typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow !== window) {
            log('④ 页面 XHR 可访问=' + (typeof unsafeWindow.XMLHttpRequest));
        } else {
            log('④ 拿不到页面 window（无法直接改页面对象）');
        }
    } catch (e) {
        log('④ 页面 window 访问异常: ' + e.message);
    }

    // 测内联脚本能不能在页面上下文执行（免登录补丁依赖它）
    try {
        var probe = document.createElement('div');
        probe.id = 'tbjj-diag-probe';
        probe.setAttribute('style', 'display:none');
        (document.documentElement || document.body).appendChild(probe);
        var s = document.createElement('script');
        s.textContent = 'document.getElementById("tbjj-diag-probe").setAttribute("data-ok","1");';
        (document.documentElement || document.body).appendChild(s);
        s.parentNode.removeChild(s);
        var ok = probe.getAttribute('data-ok') === '1';
        log('⑤ 内联脚本=' + (ok ? '可用' : '被拦截（CSP）'));
        probe.parentNode.removeChild(probe);
    } catch (e) {
        log('⑤ 内联脚本测试异常: ' + e.message);
    }

    // 3 秒后再看一次注入时机与结果
    setTimeout(function () {
        log('⑥ 3秒后  readyState=' + document.readyState + '  用时=' + fmt(Date.now() - t0));
        try {
            var mask = document.querySelector('.login-guard-mask');
            log('⑦ 登录遮罩=' + (mask ? '存在(display:' + getComputedStyle(mask).display + ')' : '不存在'));
        } catch (e) {
            log('⑦ 遮罩检测异常: ' + e.message);
        }
        try {
            if (typeof unsafeWindow !== 'undefined' && unsafeWindow) {
                log('⑧ 页面已装钩子=' + (unsafeWindow.__tbNoLoginHooked__ ? '是' : '否'));
            }
        } catch (e) { }
        log('⑨ UA=' + navigator.userAgent.slice(0, 90));
        log('⑩ 地址=' + location.href.slice(0, 90));
    }, 3000);
})();
