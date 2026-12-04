// ==UserScript==
// @name         改 贴吧页面精简
// @namespace    https://coding.net/u/BackRunner/p/GreaseMonkey-JS/git
// @version      2.9.3
// @description  【可能是你遇到的最好用的贴吧精简脚本】，去除各种广告及扰眼模块，全面支持各种贴吧页面，免登录看帖，【倒序看帖】；本地修改版：新版（SPA）页面免登录看回复、去广告，移除已失效的旧版专属功能；桌面与 iPad/Safari 通用（document-start + 触摸自适应面板）
// @match      *://tieba.baidu.com/*
// @match      *://dq.tieba.com/*
// @match      *://jump2.bdimg.com/*
// @match      *://jump.bdimg.com/*
// @exclude      *://tieba.baidu.com/f/fdir*
// @run-at       document-start
// 故意不使用 @require：油猴类管理器会在执行脚本前先下载 require 的资源，
// 移动端网络慢时会把注入整体拖后几秒，直接导致免登录补丁错过登录态请求。
// jQuery 改由脚本自己异步加载（见 ensureJQuery），只影响设置面板。
// @license      MIT
// @grant        unsafeWindow
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_info
// 本地修改版：注释掉更新地址，避免被线上版本覆盖掉对新版页面的适配
// @downloadURL https://update.greasyfork.org/scripts/476003/%E6%94%B9%20%E8%B4%B4%E5%90%A7%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80.user.js
// @updateURL https://update.greasyfork.org/scripts/476003/%E6%94%B9%20%E8%B4%B4%E5%90%A7%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80.meta.js
// ==/UserScript==

// ====  Tips =====
// 本脚本为桌面浏览器与 iPad/Safari 通用版本：
// · 桌面（Tampermonkey / Violentmonkey）：面板在右上角，鼠标悬停展开
// · iPad/iPhone（Stay for Safari、Userscripts 等扩展）：面板在右下角，点击展开
//   Safari 本身不支持用户脚本，必须装扩展；装好后在 设置 → Safari → 扩展 里允许该站点运行
// 脚本已固定 @run-at document-start 并等待 body 后执行，无需再手动调整加载时机
// 请根据您的需要根据下面代码的注释选择需要隐藏的模块，有不想隐藏的模块可以注释掉那一行代码
// 请根据您的需要与注释调整变量定义内的内容
// 您自行修改的代码会在更新的时候被覆盖，建议您备份您修改的内容
// 遇到问题请立即反馈
// ==== Donate ====
// 如果您觉得本脚本好用可以赞助我一点零花
// donate@backrunner.top (支付宝)
// === 更新日志 ===
// 2026.12.04 - 2.9.1
// 修复移动端（iPad/Safari）需要反复刷新才生效的问题：
// 1. 免登录钩子与 CSS 不再等待 jQuery，页面 body 一到就装（此前要等 @require 或多个 CDN 兜底完成，经常错过登录态请求）
// 2. jQuery 三个 CDN 改为并行竞速，4 秒超时直接放行，核心功能不受影响
// 3. 新增 unsafeWindow 直改 XHR 原型的挂载路径，内联脚本被站点 CSP 拦截时也能生效
// 4. 遮罩兜底：即使钩子装晚了，也用 CSS 隐藏「登录后查看全部评论内容」，内容照常可读可加载
// 5. GM 存储读写加兜底，扩展不提供 GM_getValue 时退回 localStorage，不再整脚本报错
// 2026.12.01 - 2.9.0（合并版）
// 桌面版与 iPad/Safari 版合并为单一脚本：统一 document-start + 等待 body、jQuery 多源兜底、
// unsafeWindow 缺失兜底、面板按触摸/鼠标自动切换交互方式
// 2026.12.01 - 2.8.4
// 移除版本更新弹窗（updateAlert），脚本静默运行
// 2026.12.01 - 2.8.3
// 适配 Stay / Userscripts 等 Safari 扩展：@run-at 改 document-start 并等待 body 后执行，
// jQuery 换 staticfile 镜像并带多源兜底，unsafeWindow 缺失时改用 DOM 判断新旧版，
// 面板在触摸设备上改为点击展开、贴右下角向上弹出、加大点击区域
// 2026.12.01 - 2.8.3（本地修改版）
// 新版页面去除信息流广告卡（帖子页、吧页列表），侧边栏不做改动
// 2026.12.01 - 2.8.2（本地修改版）
// 移除已失效的旧版专属功能：群组页面适配（功能已下线）、底部信息栏（新版无挂载点）、
// 空的废弃变量清理函数；旧版 CSS 规则与逐元素清理改为仅在新版以外的页面执行；
// 控制面板在新版页面启用自带样式（原本依赖旧版顶栏 #com_userbar，新版完全失效）
// 2026.12.01 - 2.8.1（本地修改版）
// 新版（SPA）页面也支持免登录查看全部楼层与楼中楼回复
// 原理：改写 /c/s/pc/sync 接口返回的登录态，绕过前端的「登录后查看全部评论内容」遮罩
// 2020.01.16 - 2.8.0
// 修复问题
// 2018.12.26 - 2.7.15
// 修复Chrome新版本上的兼容问题。
// 2018.10.21 - 2.7.14
// 添加一个域名重定向规则
// 2018.10.13 - 2.7.13
// 更换jQuery的CDN，脚本加载提速
// 修复了一些问题
// ================


(function() {
    //=========================
    //        变量定义
    //=========================
    var sleepTime;
    var sleepTimeWhenPageTurn;
    var reverseSleepTime;
    var postprocess;
    var homePageProcess;
    var noLoginProcess;
    var reverse;
    var homeProcess;
    var isHeadimg;
    var checkrate;
    var delayScriptRunTimes;
    var isRedirect;
    var displayLive;
    var displaySign;
    var autoCloseGuide;
    //脚本固定开关
    var isCtrlPanelOn;
    var homePageMatch = RegExp("(http|https):\/\/tieba.baidu.com\/(#*$)|(http|https):\/\/tieba.baidu.com\/(index\.html#*$)");
    //=====================
    //以上内容可以修改，请勿修改以下内容
    //=====================
    var startTime = new Date().getTime();
    var finishTime = -1;
    //先抓住 GM 存储函数（部分扩展只提供 GM.getValue 这类异步接口，或完全不给）
    var __gmGet = (typeof GM_getValue === 'function') ? GM_getValue : null;
    var __gmSet = (typeof GM_setValue === 'function') ? GM_setValue : null;
    var __gmDel = (typeof GM_deleteValue === 'function') ? GM_deleteValue : null;
    //存储读写：GM 存储不可用时退回 localStorage，避免整个脚本因为读设置失败而挂掉
    function storeGet(name, defaultValue){
        if (__gmGet){
            try{
                var value = __gmGet(name, defaultValue);
                if (value !== undefined){
                    return value;
                }
            } catch(e){}
        }
        try{
            var raw = window.localStorage.getItem('tbjj_' + name);
            if (raw !== null){
                return JSON.parse(raw);
            }
        } catch(e){}
        return defaultValue;
    }
    function storeSet(name, value){
        if (__gmSet){
            try{
                __gmSet(name, value);
                return;
            } catch(e){}
        }
        try{
            window.localStorage.setItem('tbjj_' + name, JSON.stringify(value));
        } catch(e){}
    }
    function storeDel(name){
        if (__gmDel){
            try{
                __gmDel(name);
            } catch(e){}
        }
        try{
            window.localStorage.removeItem('tbjj_' + name);
        } catch(e){}
    }
    //是否为新版（SPA 前端）页面
    //旧版页面是服务端渲染，一定会带 PageData；新版是纯前端应用，没有这个对象
    function isNewTieba(){
        try{
            //旧版页面是服务端渲染，一定带这些顶栏容器（先看 DOM，Safari 下拿不到 unsafeWindow 也可靠）
            if (document.getElementById('com_userbar') || document.querySelector('#j_core_title_wrap, .core_title_wrap, .wrap1')){
                return false;
            }
            //再看 PageData（部分沙箱里 unsafeWindow 不存在，需逐个兜底）
            try{
                if (typeof unsafeWindow !== 'undefined' && typeof unsafeWindow.PageData !== 'undefined'){
                    return false;
                }
            } catch(e){}
            try{
                if (typeof window.PageData !== 'undefined'){
                    return false;
                }
            } catch(e){}
            return true;
        } catch(e){
            return true;
        }
    }
    //等待 body 出现（@run-at document-start 下此时还没有 body）
    function waitForBody(callback){
        var done = false;
        function run(){
            if (done){
                return;
            }
            done = true;
            callback();
        }
        if (document.body){
            run();
            return;
        }
        var timer = setInterval(function(){
            if (document.body){
                clearInterval(timer);
                run();
            }
        }, 10);
        //兜底：万一轮询没命中，DOM 解析完成时再执行一次
        document.addEventListener('DOMContentLoaded', function(){
            clearInterval(timer);
            run();
        });
    }
    //确保 jQuery 可用
    //多个 CDN 并行竞速（串行等待最坏要等十几次超时），谁先到用谁；超时后直接放弃，不影响核心功能
    function ensureJQuery(callback){
        if (typeof jQuery !== 'undefined'){
            callback();
            return;
        }
        var urls = [
            'https://cdn.staticfile.net/jquery/3.4.1/jquery.min.js',
            'https://cdn.jsdelivr.net/npm/jquery@3.4.1/dist/jquery.min.js',
            'https://lib.baomitu.com/jquery/3.4.1/jquery.min.js'
        ];
        var finished = false;
        function finish(reason){
            if (finished){
                return;
            }
            finished = true;
            if (typeof jQuery === 'undefined'){
                console.warn('贴吧页面精简: jQuery 未能加载（' + reason + '）');
            }
            callback();
        }
        var pending = urls.length;
        for (var i = 0; i < urls.length; i++){
            (function(url){
                var s = document.createElement('script');
                s.src = url;
                s.onload = function(){
                    if (typeof jQuery !== 'undefined'){
                        finish('ok');
                        return;
                    }
                    if (--pending <= 0){
                        finish('all-failed');
                    }
                };
                s.onerror = function(){
                    if (--pending <= 0){
                        finish('all-failed');
                    }
                };
                (document.head || document.documentElement).appendChild(s);
            })(urls[i]);
        }
        //兜底：4 秒还没好就先放行，核心功能不受影响
        setTimeout(function(){
            finish('timeout');
        }, 4000);
    }
    //=========================
    //        主执行区
    //=========================
    //第一阶段：核心功能，不依赖 jQuery
    //jQuery 在移动端扩展里可能要等好几秒（@require 失败还要走多源兜底），
    //如果等它到位再装免登录钩子，就会错过 /c/s/pc/sync 请求，只能刷新碰运气
    waitForBody(function(){
        //控制台信息
        console.warn('贴吧页面精简: 初始化');
        //初始化
        initialize();
        console.warn('贴吧页面精简: 启动');
        //重定向
        if (isRedirect){
            redirect();
        }
        //css修改
        appendCSS();
        //免登录
        if (noLoginProcess){
            if (isNewTieba()){
                //新版页面没有 PageData，改为改写接口返回的登录态
                noLoginNew();
            } else {
                noLogin();
            }
        }
        //自检：判断钩子有没有赶上登录态请求，必要时自动刷新一次
        console.warn('贴吧页面精简: 自检已排队');
        setTimeout(function(){
            selfCheck();
        }, 2500);
    });
    //第二阶段：依赖 jQuery 的界面部分
    waitForBody(function(){
    ensureJQuery(function(){
    if (typeof jQuery === 'undefined'){
        console.warn('贴吧页面精简: jQuery 不可用，跳过界面相关功能（核心功能已生效）');
        return;
    }
    if (postprocess){
        //惰性脚本执行
        $(document).ready(function(){
            //加载计时
            finishTime = new Date().getTime() - startTime;
            console.log('贴吧页面精简: 页面加载用时: ' + finishTime);
            console.warn('贴吧页面精简: 开始执行惰性脚本');
            //控制面板
            try{
                console.warn('贴吧页面精简: 正在创建控制面板');
                if(isCtrlPanelOn){
                    createControlPanel();
                }
            } catch(e){
                console.error(e);
            }
            //以下清理全部依赖旧版页面的 DOM 结构，在新版页面里找不到对应元素，因此直接跳过
            if (!isNewTieba()){
                //导航栏翻页监听
                addListenerToNav();
                //列表翻页监听
                if (window.location.search.indexOf("kw=")!= -1 && window.location.href.indexOf("search")==-1){
                    addListenerToList();
                    adinListClean();
                    disableForumCard();
                    //自动收起指引 *20180509
                    closeGuide();
                    //弹框关闭 *20181013
                    removePopupModal();
                    //关注按钮修复 *20200116
                    fixFocusButton();
                } else {
                    if (window.location.href.indexOf("tieba.baidu.com/p/") != -1){
                        addListenerToPage();
                        tpointADClean();
                        adinPageClean();
                        reverseorder();
                    } else {
                        if (homePageMatch.test(window.location.href)){
                            bindCleanIndexADEvent();
                        }
                    }
                }
            } else {
                console.warn('贴吧页面精简: 当前为新版页面，跳过旧版页面的清理逻辑');
            }
        });
        //延迟执行
        setTimeout(function(){
            var interval = setInterval(check,sleepTime * checkrate);
            var n=0;
            function check(){
                var times = n+1;
                console.warn('贴吧页面精简: 延迟脚本正在执行第 ' + times + ' 次');
                //控制面板
                try{
                    console.warn('贴吧页面精简: 正在创建控制面板');
                    if(isCtrlPanelOn){
                        createControlPanel();
                    }
                } catch(e){
                    console.error(e);
                }
                //以下清理全部依赖旧版页面的 DOM 结构，在新版页面里找不到对应元素，因此直接跳过
                if (!isNewTieba()){
                    //导航栏翻页监听
                    addListenerToNav();
                    //列表翻页监听
                    if (window.location.search.indexOf("kw=")!= -1 && window.location.href.indexOf("search")==-1){
                        addListenerToList();
                        adinListClean();
                        disableForumCard();
                        //自动收起指引 *20180509
                        closeGuide();
                        //弹框关闭 *20181013
                        removePopupModal();
                        //修复关注按钮 *20200116
                        fixFocusButton();
                    } else {
                        if (window.location.href.indexOf("tieba.baidu.com/p/") != -1){
                            addListenerToPage();
                            tpointADClean();
                            adinPageClean();
                            reverseorder();
                        } else {
                            if (homePageMatch.test(window.location.href)){
                                bindCleanIndexADEvent();
                                cleanADinIndex();
                            }
                        }
                    }
                }
                reStart();
                function reStart(){
                    n++;
                    if (n>delayScriptRunTimes-1){
                        clearInterval(interval);
                    }
                }
            }
        },sleepTime);
    } else {
        setTimeout(function(){
            var interval = setInterval(check,sleepTime * checkrate);
            var n = 0;
            function check(){
                //控制面板
                try{
                    console.warn('贴吧页面精简: 正在创建控制面板');
                    if(isCtrlPanelOn){
                        createControlPanel();
                    }
                } catch(e){
                    console.error(e);
                }
                n++;
                if (n>delayScriptRunTimes -1){
                    clearInterval(interval);
                }
            }
        });

        $(document).ready(function(){
            //加载计时
            finishTime = new Date().getTime() - startTime;
            console.log('贴吧页面精简: 页面加载用时: ' + finishTime);
            //控制面板
            try{
                console.warn('贴吧页面精简: 正在创建控制面板');
                if(isCtrlPanelOn){
                    createControlPanel();
                }
            } catch(e){
                console.error(e);
            }
        });
        console.warn('贴吧页面精简: 后处理脚本已跳过');
    }
    }); //ensureJQuery
    }); //waitForBody
    //=========================

    //=========================
    //功能区 请勿修改下面的内容
    //=========================
    //初始化
    function initialize(){
        sleepTime = initialize_var("sleepTime",300);
        sleepTimeWhenPageTurn = initialize_var("sleepTimeWhenPageTurn",800);
        reverseSleepTime = initialize_var("reverseSleepTime",200);
        postprocess = initialize_var("postprocess",true);
        isRedirect = initialize_var("isRedirect",true);
        homePageProcess = initialize_var("homePageProcess",true);
        noLoginProcess = initialize_var("noLoginProcess",true);
        reverse = initialize_var("reverse",false);
        homeProcess = initialize_var("homeProcess",true);
        isHeadimg = initialize_var("isHeadimg",false);
        checkrate = initialize_var("checkrate",1);
        delayScriptRunTimes = initialize_var("delayScriptRunTimes",6);
        displayLive = initialize_var("displayLive",false);
        displaySign = initialize_var("displaySign",false);
        autoCloseGuide = initialize_var("autoCloseGuide",true);
        //固定开关 *20180510
        isCtrlPanelOn = initialize_var("isCtrlPanelOn",true);
    }
    function initialize_var(name,defaultSet){
        var obj = storeGet(name,defaultSet);
        if (obj === undefined){
            obj = defaultSet;
        }
        return obj;
    }
    //css修改
    function appendCSS(){
        var cssText = "";
        //以下规则全部是旧版页面的类名，新版页面一个都不存在，因此在新版下不注入
        if (!isNewTieba()){
        //顶部直播栏
        cssText += '#video_frs_head {display: none !important;}';
        //右侧会员模块
        cssText += '.celebrity {display: none !important;}';
        //右侧我的应用模块
        cssText += '.my_app {display: none !important;}';
        //热议榜
        cssText += '.topic_list_box {display: none !important;}';
        //广告灰色label
        cssText += '.label_text {display: none !important;}';
        //右边一排图标
        cssText += '.j_icon_slot {display: none !important;}';
        //会员图标（会造成用户名左移，一定程度上影响整体美观）
        //cssText += '.icon_tbworld {display: none !important;}';
        //您可能感兴趣的吧
        cssText += '.forum_recommend {display: none !important;}';
        //右上角应用中心
        cssText += '.u_menu_wrap.u_appcenterEntrance_wrap {display: none !important;}';
        //右上角会员官网
        cssText += '.u_joinvip_wrap.vip_red.j_btn_getmember {display: none !important;}';
        cssText += '.u_joinvip {display: none !important;}';
        //内页顶部banner
        cssText += '.l_banner {display: none !important;}';
        //内页成就section
        cssText += '.achievement_medal_section {display: none !important;}';
        //顶部游戏信息
        cssText += '.game-head-game-info-wrapper {display: none !important;}';
        //内页送礼物按钮
        cssText += '.post-foot-send-gift-btn {display: none !important;}';
        //会员挽尊按钮
        cssText += '.save_face_bg {display: none !important;}';
        cssText += '.save_face_bg_2 {display: none !important;}';
        //底部游戏开测
        cssText += '#duoku_servers_list {display: none !important;}';
        //右侧热门卡包
        cssText += '.u9_aside {display: none !important;}';
        //右侧小说人气榜
        cssText += '.novel-ranking-frs-body {display: none !important;}';
        //头像下面的一排图标
        cssText += '.icon_wrap {display: none !important;}';
        //贴吧触点推广图片（在延迟处理前预处理）
        cssText += '.tpoint-imgs {display: none !important;}';
        //右下角炮筒
        cssText += '.j-firework-sender {display: none !important;}';
        //访谈直播
        if (!displayLive){
            cssText += '.interview {display: none !important;}';
        }
        //贴内相关推荐
        cssText += '.thread_recommend {display: none !important;}';
        //贴内广告
        cssText += '.iframe_wrapper {display: none !important;}';
        //右侧贴吧作者认证
        cssText += '.author-manager {display: none !important;}';
        //输入框placeholder
        cssText += '.tb_poster_placeholder {display: none !important;}';
        //图片签名档
        if (!displaySign){
            cssText += '.j_user_sign {display: none !important;}';
            cssText += '.d_sign_split {display: none !important;}';
        }
        //会员名牌
        cssText += '.pb_nameplate {display: none !important;}';
        //右侧菜单栏精简
        cssText += '.tbui_fbar_props {display: none !important;}';
        cssText += '.tbui_fbar_tsukkomi {display: none !important;}';
        //吧主专版
        cssText += '.tbui_fbar_bazhu {display: none !important;}';
        //右侧可点击广告
        if (window.location.href !== "http://tieba.baidu.com/" && window.location.href !== "https://tieba.baidu.com/"){
            cssText += '.j_click_stats {display: none !important;}';
        }
        //右侧视频推荐
        cssText += '#video_aside {display: none !important;}';
        //一楼电影广告
        cssText += '.tpoint-skin {display: none !important;}';
        //直播页面底部弹出栏
        cssText += '.attention_tip_wrap {display: none !important;}';
        //底部注册/登录横条
        cssText += '.guidance_fc {display: none !important;}';
        //content-ad span
        cssText += '.content-ad {display: none !important;}';
        //head ad span
        cssText += '.head_ad_tag {display: none !important;}';
        cssText += '.head_ad_pop {display: none !important;}';
        //会员置顶bubble
        cssText += '#tb_message_tip_d {display: none !important;}';
        //应用中心nav
        cssText += '.app_forum_top_nav {display: none !important;}';
        cssText += '#j_core_title_wrap {top:0px !important;}';
        //顶栏会员
        cssText += '.u_member {display: none !important;}';
        //导航栏游戏
        cssText += '#j_navtab_game {display: none !important;}';
        //发帖框气泡
        cssText += '.ui_bubble_body {display: none !important;}';
        //礼赞
        cssText += '.gift-goin {display: none !important;}';
        //漂流瓶
        cssText += '.tbui_fbar_nobottle {display: none !important;}';
        //扫描下载APP
        cssText += '.app_download_box {display: none !important;}';
        //某个右侧浮动广告的close按钮
        cssText += '.j_click_close {display: none !important;}';
        //618 Banner
        cssText += '.showBar {display: none !important;}';
        //右上角气泡
        cssText += '.ui_bubble_content {display: none !important}';
        //Hao123
        cssText += '.j_u_menu_extra_url_link {display: none !important}';
        //大家都在搜
        cssText += '.search_back_box {display:none !important}';
        //下载APP
        cssText += '.tbui_fbar_down {display:none !important}';
        //nani
        cssText += '.nani_app_download_box {display:none !important;}';
        //会员菜单
        cssText += '.u_menu_member {display:none !important;}';
        //菜单 *20181012
        cssText += '.u_mytbmall,.u_game,.u_blue{display:none !important;}';
        }

        //主页模块精简
        if (homePageProcess && !isNewTieba()){
            if (homePageMatch.test(window.location.href)){
                //顶部
                try{
                    if (unsafeWindow.PageData.user.is_login === 1){
                        cssText += '.top-sec {display: none !important;}';
                    }
                } catch (e){
                    console.error('贴吧页面精简: 登录状态检查错误');
                    console.error(e);
                }
                //直播秀
                cssText += '.spage_liveshow_slide {display: none !important;}';
                //以下模块因为在右侧有一个下滑页面时让模块仍然保持在可视区域内的设计，单独精简一个会造成滚动页面时模块错位，所以全部精简
                //乱七八糟的滚动活动模块
                cssText += '#plat_act_wrapper {display: none !important;}';
                //豪友俱乐部
                cssText += '.member_rank {display: none !important;}';
                //媒体进驻
                cssText += '#adide_platform {display: none !important;}';
                //贴吧娱乐
                cssText += '#media_item {display: none !important;}';
                //我的游戏
                cssText += '#spage_game_tab_wrapper {display: none !important;}';
                //公告板
                cssText += '#notice_item {display: none !important;}';
                //调整位置 *20171223
                cssText += '.right-sec {margin-top:-15px !important;}';
                //贴吧精选专题 *20171223
                cssText += '.aggregate_entrance_wrap {display:none !important;}';
                //未登录时的滚动横幅 *20180504
                cssText += '#rec_left {display:none !important;} #rec_right{float:right;position:absolute;right:30px;margin-top:15px;}';
                //用户面板的一些图表等 *20181012
                cssText += '.icon_tbworld {display:none !important;} .user_score{display:none !important;}';

                //贴吧首页右侧广告、辅助模式
                cssText += '#right_wrap {display:none !important;} #spage-tbshare-container{display:none !important;} ul.tbui_aside_float_bar{display:none !important;}';
                //头部导航内容
                cssText += '.search_top{visibility:hidden !important;}'
                //左边贴吧分类
                cssText +='.u-f-t.ufw-gap, #f-d-w{display:none !important;}'
                //搜索前6个隐藏(.operation_item)、个性动态
                cssText +='li:has(> div.operation_item),li.break_title:has(> span.break_tip),  .sub_nav_list>li:nth-child(4){display:none !important;}'
                //隐藏个性动态
                //cssText +='li:has(> div.operation_item),li.break_title:has(> span.break_tip), .sub_nav_list>li:nth-child(-n+2), .sub_nav_list>li:nth-child(4){display:none !important;}'
                //左边个人信息
                cssText += '.left-sec{display:none !important;} .page-container .content-sec{background:none!important;}'
                //热门吧改ui
                //cssText +='.page-container .main-sec{width:90% !important;}'
                cssText += '.page-container .content-sec, .page-container .right-sec, #forum_rcmd{width:auto !important;}'
                //个性动态改ui
                cssText += '.page-container .r-left-sec{width:100% !important;}'
                cssText += '.sub_nav_wrap{background:none!important;width:auto !important;display:flex;justify-content:center;}'
                cssText += '.new_list li{display:flex;justify-content:center;font-size:16px;} .n_right{width:600px !important;}'
                //贴吧名 字体大小
                cssText += '.n_right .title-tag-wraper .n_name{font-size:20px !important;}'
                //帖子标题 字体大小
                cssText += '.n_right .thread-name-wraper .title{font-size:18px !important;}'
                //帖子内容 字体大小
                cssText += '.n_right  .n_txt{font-size:16px !important;}'
                //帖子作者与时间 字体大小
                cssText += '.n_right .n_reply{font-size:14px !important;}'
            }
        }

        //个人主页精简
        if (homeProcess){
            if (window.location.href.indexOf("tieba.baidu.com/home") !== -1){
                //右侧礼物面板
                cssText += ".ihome-aside-gift-center {display: none !important}";
                //求婚按钮
                cssText += ".userinfo-marry {display: none !important}";
                //我的夺宝
                cssText += ".ihome-aside-grab-treasure {display: none !important}";
                //我的T豆、蓝钻
                cssText += ".userinfo_scores {display: none !important}";
            }
        }

        //列表页头图精简（旧版专属）
        if (!isNewTieba() && window.location.href.indexOf("tieba.baidu.com/f") !== -1){
            if (isHeadimg){
                cssText += ".head_banner_img,.head_ad_pop,.head_banner {display: none !important}";
                //顶部css调整 *20171223
                cssText += '.head_content {padding-top:20px !important}';
                cssText += '.card_banner,.plat_recom_carousel {display:none !important}';
                cssText += '.card_head {width:70px !important;height:70px !important;margin-bottom:10px !important;margin-top:100px !important}';
                cssText += '.card_head_img {width:70px !important;height:70px !important;}';
                cssText += '.card_title {margin-left:-50px !important;}';
                cssText += '.card_slogan {margin-left:-50px !important;}';
            }
        }

        //新版页面：只处理广告，侧边栏保持原样
        if (isNewTieba()){
            //信息流广告卡（帖子页 / 吧页列表通用），隐藏后虚拟列表项高度会塌陷为 0，不会留白
            cssText += '.pb-ad-wrapper,.feed-ad-container,.ad-content-wrapper,.ad-comment-content{display:none !important;}';
            cssText += '.virtual-list-item[data-key^="ad__"]{display:none !important;}';
            //免登录开启时兜底隐藏「登录后查看全部评论内容」的遮罩
            //遮罩是绝对定位的白色渐变层，隐藏它不影响布局；这样即使 XHR 钩子装晚了，内容也不会被挡住
            if (noLoginProcess){
                cssText += '.login-guard-mask{display:none !important;}';
                cssText += '.pc-pb-comments-login-guard{overflow:visible !important;max-height:none !important;}';
            }
        }

        //设置面板css
        cssText += '#backrunnerJSSetting_root {right:0 !important;} #backrunnerJSSetting_con {right:0 !important;width:200px important;}';
        cssText += '#backrunnerJSSetting_con a {display:block !important;white-space:nowrap; !important}';
        cssText += '#backrunnerJSSetting_con li {line-height:23px !important;display:block !important;white-space:nowrap !important;}';
        cssText += '#backrunnerJSSetting_con li a {padding-top:0px !important;padding-bottom:0px !important;padding-right:1em !important;padding-left:1em !important;margin:0 !important;line-height:2.4em !important;}';
        cssText += '.search_nav {margin-right:470px !important;}';

        //新版页面没有旧版顶栏样式，控制面板需要自带一套样式
        if (isNewTieba()){
            cssText += '#backrunnerJSSetting_host .u_menu_item {display:block !important;padding:2px 10px !important;background:#fff !important;border:1px solid #e6e6e6 !important;border-radius:6px !important;cursor:pointer !important;line-height:22px !important;color:#333 !important;font-size:13px !important;}';
            //注意：display 不能加 !important，否则鼠标移入时脚本写入的内联 display:block 会被覆盖
            cssText += '#backrunnerJSSetting_host .u_ddl {position:absolute !important;right:0 !important;top:28px !important;display:none;text-align:left !important;}';
            cssText += '#backrunnerJSSetting_host .u_ddl_con {width:210px !important;max-height:70vh !important;overflow:auto !important;background:#fff !important;border:1px solid #e6e6e6 !important;border-radius:8px !important;box-shadow:0 6px 20px rgba(0,0,0,.15) !important;padding:8px !important;}';
            cssText += '#backrunnerJSSetting_host #backrunnerJSSetting_con li {line-height:24px !important;display:block !important;white-space:nowrap !important;font-size:13px !important;}';
            cssText += '#backrunnerJSSetting_host #backrunnerJSSetting_con li a {display:block !important;padding:0 6px !important;margin:0 !important;line-height:2em !important;color:#333 !important;}';
            cssText += '#backrunnerJSSetting_host input[type=text] {width:46px !important;margin-left:6px !important;}';
        }

        //触摸设备（iPad / iPhone）面板：贴右下角、向上展开、加大点击区域
        cssText += '#backrunnerJSSetting_host.tb-touch .u_ddl {top:auto !important;bottom:30px !important;}';
        cssText += '#backrunnerJSSetting_host.tb-touch .u_menu_item {padding:8px 14px !important;font-size:15px !important;}';
        cssText += '#backrunnerJSSetting_host.tb-touch .u_ddl_con {width:250px !important;max-height:60vh !important;}';
        cssText += '#backrunnerJSSetting_host.tb-touch #backrunnerJSSetting_con li {line-height:34px !important;font-size:15px !important;}';
        cssText += '#backrunnerJSSetting_host.tb-touch input[type=checkbox] {width:18px !important;height:18px !important;vertical-align:middle !important;}';
        cssText += '#backrunnerJSSetting_host.tb-touch input[type=text] {width:56px !important;height:26px !important;font-size:15px !important;}';

        //reverse相关css *20171223
        cssText += '.br_reverse_li {display:inline-block !important;margin-left:15px !important;margin-top:-14px !important;}';
        cssText += '.core_title_txt {width:400px !important;}';

        console.log('贴吧页面精简: css创建完成');

        var element = document.createElement('link');
        element.rel="stylesheet";
        element.type="text/css";
        element.href='data:text/css,'+cssText;

        document.documentElement.appendChild(element);

        var modStyle = document.querySelector('#modCSS');
        if (modStyle === null){
            modStyle = document.createElement('style');
            modStyle.id = 'modCSS';
            document.body.appendChild(modStyle);
            modStyle.innerHTML = cssText;
        }
        console.log('贴吧页面精简: css已添加');
    }
    //列表翻页监听
    function addListenerToList(){
        $('#frs_list_pager a').each(function(){
            this.addEventListener('click',listPageTurnEvent);
        });
        console.log('贴吧页面精简: 列表翻页监听添加完毕');
    }
    //帖子、精品翻页监听
    function addListenerToNav(){
        $('.nav_list li').each(function(){
            if(this.attributes['data-tab-main'] || this.attributes['data-tab-good']){
                this.getElementsByTagName('a')[0].addEventListener('click',listPageTurnEvent);
            }
        });
    }
    //列表翻页监听事件
    function listPageTurnEvent(){
        console.warn('贴吧页面精简: 列表翻页事件触发');
        setTimeout(function(){
            var interval = setInterval(check,sleepTimeWhenPageTurn * checkrate);
            function check(){
                addListenerToNav();
                addListenerToList();
                adinListClean();
            }
            setTimeout(function(){
                addListenerToNav();
                addListenerToList();
                adinListClean();
            },sleepTime);
            setTimeout(function(){
                addListenerToNav();
                addListenerToList();
                adinListClean();
                clearInterval(interval);
            },finishTime/3);
        },sleepTimeWhenPageTurn);
    }
    function addListenerToPage(){
        $('.l_pager a').each(function(){
            this.addEventListener('click',pageTurnEvent);
        });
        console.log('贴吧页面精简: 帖子翻页监听添加完毕');
    }
    function pageTurnEvent(){
        console.warn('贴吧页面精简: 帖子翻页事件触发');
        setTimeout(function(){
            var interval = setInterval(check,sleepTimeWhenPageTurn * checkrate);
            function check(){
                addListenerToNav();
                addListenerToPage();
                adinPageClean();
                tpointADClean();
                reverseorder();
            }
            setTimeout(function(){
                addListenerToNav();
                addListenerToPage();
                adinPageClean();
                tpointADClean();
                reverseorder();
            },sleepTime);
            setTimeout(function(){
                addListenerToNav();
                addListenerToPage();
                adinPageClean();
                tpointADClean();
                reverseorder();
                clearInterval(interval);
            },finishTime/3);
        },sleepTimeWhenPageTurn);
    }
    //触点推广
    function tpointADClean(){
        console.log('贴吧页面精简: 开始精简触点推广');
        var pointad = document.getElementsByClassName('tpoint-imgs');
        console.log('贴吧页面精简: 抓取到的广告元素数量: '+pointad.length);
        for(var i=0;i<pointad.length;i++){
            pointad[i].parentNode.parentNode.parentNode.parentNode.parentNode.parentNode.removeChild(pointad[i].parentNode.parentNode.parentNode.parentNode.parentNode);
        }
        console.log('贴吧页面精简: 触点推广精简完毕');
    }

    //列表内广告
    function adinListClean(){
        console.log('贴吧页面精简: 开始精简列表内广告');
        var adinList = document.getElementsByClassName('threadlist_rep_num');
        var num = 0;
        console.log('贴吧页面精简: 列表内元素抓取量: '+adinList.length);
        for (var i=0;i<adinList.length;i++){
            if (adinList[i].title === "广告" || adinList[i].title === "热门"){
                num++;
                adinList[i].parentNode.parentNode.parentNode.parentNode.removeChild(adinList[i].parentNode.parentNode.parentNode);
            }
        }
        console.log('贴吧页面精简: 列表内广告精简完毕，共精简 '+ num + ' 个');
        //新增根据class过滤
        var list = document.getElementById('thread_list').children;
        for (i=0;i<list.length;i++){
            var className=list[i].getAttribute('class');
            if (className != null){
                if (list[i].getAttribute('class').indexOf('thread_top_list_folder')==-1 && list[i].getAttribute('class').indexOf('j_thread_list')==-1){
                    list[i].parentNode.removeChild(list[i]);
                }
            }
        }
        console.log('贴吧页面精简: 扫描列表精简其他广告');
        //清理无用tab *20181012
        var tabs = document.getElementsByClassName("j_tbnav_tab_a");
        for (i=0;i<tabs.length;i++){
            if (tabs[i].innerHTML.indexOf("直播") != -1){
                tabs[i].parentNode.removeChild(tabs[i]);
            }
            if (tabs[i].innerHTML.indexOf("应用") != -1){
                tabs[i].parentNode.removeChild(tabs[i]);
            }
        }
    }

    //贴内广告
    function adinPageClean(){
        console.log('贴吧页面精简: 开始精简贴内广告');
        var ad = document.getElementsByClassName('iframe_wrapper');
        console.log('贴吧页面精简: 抓取到的广告元素数量: '+ad.length);
        for(var i=0;i<ad.length;i++){
            ad[i].parentNode.parentNode.removeChild(ad[i].parentNode);
        }
        console.log('贴吧页面精简: 贴内广告精简完毕');
        //贴内插入广告
        var plus = document.getElementsByClassName('d_name');
        for (i=0;i<plus.length;i++){
            var dat = plus[i].getAttribute('data-field');
            if(!dat || !dat.replace(/\s/g,'')){
                plus[i].parentNode.parentNode.parentNode.parentNode.removeChild(plus[i].parentNode.parentNode.parentNode);
            }
        }
    }

    //免登录看帖
    function noLogin(){
        try{
            var login = document.createElement('script');
            login.innerHTML="PageData.user.is_login = true";
            document.head.appendChild(login);
        } catch(e){
            console.error('贴吧页面精简: 免登录看帖加载错误');
            console.error(e);
        }
    }

    //新版（SPA 前端）免登录看帖
    //新版页面没有 PageData，登录态由 /c/s/pc/sync 接口下发（"user":{"is_login":0}），
    //前端据此在评论区盖一层「登录后查看全部评论内容」的遮罩，并让楼中楼的「展开 N 条回复」走登录流程。
    //这里在页面上下文里改写该接口返回，让前端认为已登录，从而直接展示全部楼层与楼中楼。
    function noLoginNew(){
        try{
            //路径一：扩展提供了 unsafeWindow，直接从沙箱改页面上的 XHR 原型
            //       不依赖内联脚本，站点 CSP 再严也拦不住
            var pageWin = null;
            try{
                if (typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow !== window){
                    pageWin = unsafeWindow;
                }
            } catch(e){
                pageWin = null;
            }
            if (pageWin){
                try{
                    hookPageXHR(pageWin);
                } catch(e){
                    console.warn('贴吧页面精简: unsafeWindow 方式挂载失败，改用内联脚本');
                }
            }
            //路径二：注入内联脚本，在页面上下文执行（unsafeWindow 不可用时使用）
            if (document.getElementById('tiebaNoLoginNew') === null){
                var parent = document.head || document.body || document.documentElement;
                if (!parent){
                    setTimeout(noLoginNew, 10);
                    return;
                }
                var script = document.createElement('script');
                script.id = 'tiebaNoLoginNew';
                script.textContent = '(' + hookPageXHR.toString() + ')(window);';
                parent.appendChild(script);
                script.parentNode.removeChild(script);
            }
            console.warn('贴吧页面精简: 新版免登录看帖已启用');
        } catch(e){
            console.error('贴吧页面精简: 新版免登录看帖加载错误');
            console.error(e);
        }
    }

    //页面上下文钩子：把 /c/s/pc/sync 返回的 "is_login":0 改成 1
    //既能被注入进页面执行，也能从沙箱直接传入 unsafeWindow 调用，所以不能引用任何外部变量
    function hookPageXHR(win){
        try{
            if (!win || win.__tbNoLoginHooked__){
                return;
            }
            win.__tbNoLoginHooked__ = true;
            win.__tbNoLoginHits__ = 0;
            win.__tbNoLoginPath__ = 'xhr';
            var O = win.Object || Object;
            var J = win.JSON || JSON;
            var SYNC_URL = '/c/s/pc/sync';
            var proto = win.XMLHttpRequest && win.XMLHttpRequest.prototype;
            if (!proto){
                return;
            }
            //顺带把 fetch 也兜一下（个别版本会走 fetch 拉配置）
            try{
                if (win.fetch){
                    var nativeFetch = win.fetch;
                    win.fetch = function(input){
                        var url = (typeof input === 'string') ? input : ((input && input.url) || '');
                        var p = nativeFetch.apply(this, arguments);
                        if (String(url).indexOf(SYNC_URL) === -1){
                            return p;
                        }
                        return p.then(function(res){
                            return res.text().then(function(body){
                                win.__tbNoLoginHits__ = (win.__tbNoLoginHits__ || 0) + 1;
                                try{
                                    return new win.Response(rewrite(body), { status: res.status, headers: res.headers });
                                } catch(e){
                                    return new Response(rewrite(body), { status: res.status });
                                }
                            });
                        });
                    };
                }
            } catch(e){}
            var nativeOpen = proto.open;
            var textDesc = O.getOwnPropertyDescriptor(proto, 'responseText');
            var respDesc = O.getOwnPropertyDescriptor(proto, 'response');
            function rewrite(text){
                if (typeof text !== 'string' || text.indexOf('"is_login"') === -1){
                    return text;
                }
                return text.replace(/"is_login"\s*:\s*(?:0|"0")/g, '"is_login":1');
            }
            if (textDesc && textDesc.get){
                O.defineProperty(proto, 'responseText', {
                    configurable: true,
                    get: function(){
                        var text = textDesc.get.call(this);
                        if (!this.__tbNoLogin__){
                            return text;
                        }
                        if (this.__tbNoLoginText__ === undefined){
                            try{
                                this.__tbNoLoginText__ = rewrite(text);
                            } catch(e){
                                this.__tbNoLoginText__ = text;
                            }
                        }
                        return this.__tbNoLoginText__;
                    }
                });
            }
            if (respDesc && respDesc.get){
                O.defineProperty(proto, 'response', {
                    configurable: true,
                    get: function(){
                        if (!this.__tbNoLogin__){
                            return respDesc.get.call(this);
                        }
                        var type = this.responseType;
                        if (type === '' || type === 'text'){
                            return this.responseText;
                        }
                        if (type === 'json'){
                            if (this.__tbNoLoginJson__ === undefined){
                                try{
                                    this.__tbNoLoginJson__ = J.parse(this.responseText);
                                } catch(e){
                                    this.__tbNoLoginJson__ = respDesc.get.call(this);
                                }
                            }
                            return this.__tbNoLoginJson__;
                        }
                        return respDesc.get.call(this);
                    }
                });
            }
            proto.open = function(method, url){
                try{
                    this.__tbNoLogin__ = String(url || '').indexOf(SYNC_URL) !== -1;
                    if (this.__tbNoLogin__){
                        win.__tbNoLoginHits__ = (win.__tbNoLoginHits__ || 0) + 1;
                    }
                    this.__tbNoLoginText__ = undefined;
                    this.__tbNoLoginJson__ = undefined;
                } catch(e){}
                return nativeOpen.apply(this, arguments);
            };
        } catch(e){}
    }

    //无侵入读取页面上下文的状态（注入一个同步执行的内联脚本，把结果写进属性再读回来）
    //这样在拿不到 unsafeWindow 的环境里也能判断钩子到底装没装、拦没拦到
    function probePage(){
        var result = { hook: false, hits: 0, login: '?', mask: false, maskHidden: false };
        try{
            var mask = document.querySelector('.login-guard-mask');
            result.mask = !!mask;
            if (mask){
                try{
                    result.maskHidden = getComputedStyle(mask).display === 'none';
                } catch(e){}
            }
            var root = document.documentElement || document.body;
            if (!root){
                return result;
            }
            var probe = document.createElement('div');
            probe.id = 'tbjjProbe';
            probe.setAttribute('style','display:none !important');
            root.appendChild(probe);
            var script = document.createElement('script');
            script.textContent = '(function(){var d=document.getElementById("tbjjProbe");if(!d){return;}' +
                'try{d.setAttribute("data-hook", String(!!window.__tbNoLoginHooked__));' +
                'd.setAttribute("data-hits", String(window.__tbNoLoginHits__||0));' +
                'var u={};try{u=JSON.parse(localStorage.getItem("tiabaPcLocalStorage")||"{}");}catch(e){}' +
                'd.setAttribute("data-login", String(u&&u.user?u.user.is_login:"?"));' +
                '}catch(e){}})();';
            root.appendChild(script);
            script.parentNode.removeChild(script);
            result.hook = probe.getAttribute('data-hook') === 'true';
            result.hits = parseInt(probe.getAttribute('data-hits') || '0', 10) || 0;
            var login = probe.getAttribute('data-login');
            result.login = (login === null || login === 'undefined') ? '?' : login;
            probe.parentNode.removeChild(probe);
        } catch(e){}
        return result;
    }
    //自检：确认免登录补丁真的赶上了，要是没赶上就自动刷新一次（每 60 秒最多一次，避免死循环）
    function selfCheck(){
        try{
            console.warn('贴吧页面精简: 开始自检');
            if (!isNewTieba()){
                return;
            }
            var info = probePage();
            var version = '?';
            try{
                version = GM_info.script.version;
            } catch(e){}
            var summary = '精简 v' + version +
                ' | 钩子:' + (info.hook ? '已装' : '未装') +
                ' | 命中:' + info.hits +
                ' | is_login:' + info.login +
                ' | 遮罩:' + (info.mask ? (info.maskHidden ? '已隐藏' : '存在') : '无');
            console.warn('贴吧页面精简: 自检 ' + summary);
            if (info.hits > 0){
                try{
                    sessionStorage.removeItem('tbjj_late_count');
                    sessionStorage.removeItem('tbjj_late_time');
                } catch(e){}
                return;
            }
            //命中了 0 次 → 钩子没赶上登录态请求（或根本没装上），遮罩还在就刷新重来
            if (info.mask){
                var attempts = 0;
                var lastTime = 0;
                try{
                    attempts = parseInt(sessionStorage.getItem('tbjj_late_count') || '0', 10) || 0;
                    lastTime = parseInt(sessionStorage.getItem('tbjj_late_time') || '0', 10) || 0;
                } catch(e){}
                //最多自动重试 1 次，且与上次间隔 60 秒以上，避免死循环
                if (attempts < 1 && (Date.now() - lastTime) > 60000){
                    try{
                        sessionStorage.setItem('tbjj_late_count', String(attempts + 1));
                        sessionStorage.setItem('tbjj_late_time', String(Date.now()));
                    } catch(e){}
                    console.warn('贴吧页面精简: 免登录补丁没赶上，自动刷新重试（第 ' + (attempts + 1) + ' 次）');
                    location.reload();
                    return;
                }
                console.warn('贴吧页面精简: 免登录补丁持续未生效，已停止自动刷新');
            }
            //实在不行时，在页面左下角显示一个可点开的小红点，方便反馈
            showDiagBadge(summary + ' | ' + navigator.userAgent.slice(0, 60));
        } catch(e){}
    }
    function showDiagBadge(text){
        try{
            var dot = document.getElementById('tbjjDiagDot');
            if (dot){
                var box = document.getElementById('tbjjDiagText');
                if (box){
                    box.textContent = text;
                }
                return;
            }
            if (!document.body){
                return;
            }
            dot = document.createElement('div');
            dot.id = 'tbjjDiagDot';
            dot.textContent = '!';
            dot.setAttribute('style','position:fixed !important;left:8px !important;bottom:110px !important;width:22px !important;height:22px !important;line-height:22px !important;text-align:center !important;border-radius:50% !important;background:#ff6b35 !important;color:#fff !important;font-size:14px !important;font-weight:bold !important;z-index:2147483002 !important;');
            var box = document.createElement('div');
            box.id = 'tbjjDiagText';
            box.setAttribute('style','display:none;position:fixed !important;left:8px !important;bottom:140px !important;max-width:82vw !important;padding:8px 10px !important;border-radius:8px !important;background:rgba(0,0,0,.85) !important;color:#fff !important;font-size:12px !important;line-height:1.6 !important;z-index:2147483002 !important;word-break:break-all !important;');
            box.textContent = text;
            var reload = document.createElement('div');
            reload.setAttribute('style','margin-top:6px !important;color:#8cf !important;text-decoration:underline !important;cursor:pointer !important;');
            reload.textContent = '点我重新加载（脚本修复）';
            reload.addEventListener('click', function(){
                try{
                    location.reload();
                } catch(e){}
            });
            box.appendChild(reload);
            dot.addEventListener('click', function(){
                box.style.display = (box.style.display === 'block') ? 'none' : 'block';
            });
            document.body.appendChild(dot);
            document.body.appendChild(box);
        } catch(e){}
    }

    //创建顶栏控制面板
    function createControlPanel(){
        if (document.querySelector('#backrunnerJSSetting_root') === null){
            try{
                //执行环境判断
                var isNew = isNewTieba();
                //userbar获取与主层创建
                //旧版页面挂在顶栏 #com_userbar 里；新版页面没有这个节点，创建一个固定定位的宿主节点
                var userbar = null;
                try{
                    userbar = $('#com_userbar').children('ul')[0];
                } catch(e){
                    userbar = null;
                }
                //触摸设备判断（iPad / iPhone）
                var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || /iPad|iPhone|iPod/.test(navigator.userAgent);
                if (!userbar){
                    userbar = document.createElement('div');
                    userbar.setAttribute('id','backrunnerJSSetting_host');
                    userbar.setAttribute('class', isTouch ? 'tb-touch' : '');
                    userbar.setAttribute('style', isTouch
                        ? 'position:fixed !important;right:12px !important;bottom:96px !important;z-index:2147483000 !important;'
                        : 'position:fixed !important;top:10px !important;right:150px !important;z-index:2147483000 !important;');
                    document.body.appendChild(userbar);
                }
                var li = document.createElement('li');
                var div = document.createElement('div');
                var a = document.createElement('a');

                //主层设置
                a.innerHTML = "脚本设置";

                //主层事件：鼠标设备用悬停，触摸设备用点击
                if (isTouch){
                    div.addEventListener('click', function(ev){
                        ev.preventDefault();
                        ev.stopPropagation();
                        var root = document.getElementById('backrunnerJSSetting_root');
                        if (root === null){
                            return;
                        }
                        if (root.style.display === 'block'){
                            root.setAttribute('style','display:none;');
                        } else {
                            root.setAttribute('style','display:block;right:0;');
                        }
                    });
                } else {
                    div.addEventListener('mouseenter',cpOnMouseEnter);
                    div.addEventListener('mouseleave',cpOnMouseLeave);
                }

                //菜单层创建
                var menuroot = document.createElement('div');
                var menucon = document.createElement('div');
                var menudiv = document.createElement('div');
                menuroot.setAttribute('class','u_ddl');
                menuroot.setAttribute('id','backrunnerJSSetting_root');
                menucon.setAttribute('class','u_ddl_con');
                menucon.setAttribute('id','backrunnerJSSetting_con');
                menudiv.setAttribute('class','u_ddl_con_top');
                menudiv.setAttribute('id','backrunnerJSSetting_main');
                menucon.appendChild(menudiv);
                menuroot.appendChild(menucon);

                //菜单层事件（触摸设备不绑定，避免移出即关闭）
                if (!isTouch){
                    menuroot.addEventListener('mouseenter',cpOnMouseEnter);
                    menuroot.addEventListener('mouseleave',cpOnMouseLeave);
                }

                //菜单列表创建
                var menu = document.createElement('ui');
                //0:文本框 1:复选框 2:按钮
                createMenuItem(menu,1,"postprocess","后处理脚本","");
                createMenuItem(menu,1,"isRedirect","重定向","");
                //以下开关只作用于旧版页面，新版页面下不显示
                if (!isNew){
                    createMenuItem(menu,1,"homepageprocess","主页精简","");
                    createMenuItem(menu,1,"isHeadimg","精简列表页头图","");
                    createMenuItem(menu,1,"displayLive","是否显示直播帖","");
                    createMenuItem(menu,1,"displaySign","是否显示用户签名档","");
                    createMenuItem(menu,1,"autoCloseGuide","自动收起指引","");
                    createMenuItem(menu,1,"homeProcess","个人主页精简","");
                }
                createMenuItem(menu,1,"nologin","免登录看帖","");
                if (!isNew){
                    createMenuItem(menu,1,"reverse","倒序看帖（实验性）","");
                }
                createMenuItem(menu,0,"sleepTime","主脚本延迟时间");
                createMenuItem(menu,0,"delayScriptRunTimes","延迟脚本执行次数","");
                if (!isNew){
                    createMenuItem(menu,0,"sleepTimePage","翻页脚本延迟时间","");
                    createMenuItem(menu,0,"reverseSleepTime","倒序查看脚本延迟时间","");
                }
                createMenuItem(menu,0,"checkrate","脚本延迟时间倍率","");
                createMenuItem(menu,2,"refresh","刷新页面","刷新");
                createMenuItem(menu,2,"submit","提交设置","提交");
                createMenuItem(menu,2,"reset","重置设置","重置");
                menudiv.appendChild(menu);

                //菜单入口
                div.appendChild(a);
                div.setAttribute('class','u_menu_item');
                div.setAttribute('id','backrunnerJSSetting_item');
                li.appendChild(div);
                li.appendChild(menuroot);
                userbar.appendChild(li);

                //菜单内容初始化
                menuInitialize();

                //菜单内事件创建
                createMenuEvent();
            } catch(e){
                console.error(e);
            }
        } else {
            console.warn('贴吧页面精简: 控制面板已存在');
        }
    }
    //菜单项创建
    function createMenuItem(menu,type,id,labelContent,innerContent){
        //层创建
        var li = document.createElement('li');
        var div = document.createElement('div');
        var d_a = document.createElement('div');
        var d_i = document.createElement('div');
        //层设置
        d_a.setAttribute('style','float:left;width:150px');
        switch(type){
            case 0:
                d_i.setAttribute('style','padding-top:7px;padding-left:150px;padding-right:10px;');
                break;
            case 1:
                d_i.setAttribute('style','padding-top:8px;padding-left:192px;padding-right:10px;');
                break;
            case 2:
                d_i.setAttribute('style','padding-top:6px;padding-left:150px;padding-right:10px;');
                break;
        }
        //元素创建
        var a = document.createElement('a');
        var i = document.createElement('input');
        //元素设置
        a.innerHTML = labelContent;
        switch(type){
            case 0:
                i.setAttribute('style','width:50px;text-align:right');
                i.setAttribute('id','backrunner_i_'+id);
                break;
            case 1:
                //复选框
                i.setAttribute('type','checkbox');
                i.setAttribute('id','backrunner_i_'+id);
                break;
            case 2:
                //按钮
                i = document.createElement('button');
                i.innerHTML = innerContent;
                i.setAttribute('style','width:52px');
                i.setAttribute('id','backrunner_btn_'+id);
                break;
        }

        //元素添加到层
        d_a.appendChild(a);
        d_i.appendChild(i);
        //元素层添加到主层
        div.appendChild(d_a);
        div.appendChild(d_i);
        //主层添加到li
        li.appendChild(div);
        //li添加到menu
        menu.appendChild(li);
    }
    //菜单初始化
    function menuInitialize(){
        menuInitialize_checkbox('postprocess',postprocess);
        menuInitialize_checkbox('isRedirect',isRedirect);
        menuInitialize_checkbox('homepageprocess',homePageProcess);
        menuInitialize_checkbox('homeProcess',homeProcess);
        menuInitialize_checkbox('isHeadimg',isHeadimg);
        menuInitialize_checkbox('nologin',noLoginProcess);
        menuInitialize_checkbox('reverse',reverse);
        menuInitialize_checkbox('displayLive',displayLive);
        menuInitialize_checkbox('displaySign',displaySign);
        menuInitialize_checkbox('autoCloseGuide',autoCloseGuide);
        menuInitialize_input('sleepTime',sleepTime);
        menuInitialize_input('delayScriptRunTimes',delayScriptRunTimes);
        menuInitialize_input('sleepTimePage',sleepTimeWhenPageTurn);
        menuInitialize_input('reverseSleepTime',reverseSleepTime);
        menuInitialize_input('checkrate',checkrate);
    }
    //菜单checkbox初始化
    function menuInitialize_checkbox(id,variable){
        var i = document.getElementById('backrunner_i_'+id);
        if (i !== null){
            if (variable){
                i.checked = true;
            } else {
                i.checked = false;
            }
        }
    }
    //菜单input初始化
    function menuInitialize_input(id,variable){
        var i = document.getElementById('backrunner_i_'+id);
        if (i !== null){
            i.value = variable;
        }
    }

    //菜单内事件创建
    function createMenuEvent(){
        try{
            //刷新
            var btn_refresh = document.getElementById('backrunner_btn_refresh');
            if (btn_refresh !== null){
                btn_refresh.addEventListener('click',btn_refresh_click);
            }
            //提交
            var btn_submit = document.getElementById('backrunner_btn_submit');
            if (btn_submit !== null){
                btn_submit.addEventListener('click',btn_submit_click);
            }
            //重置
            var btn_reset = document.getElementById('backrunner_btn_reset');
            if (btn_reset !== null){
                btn_reset.addEventListener('click',btn_reset_click);
            }
        }catch(e){
            console.error(e);
        }
    }
    //刷新按钮事件
    function btn_refresh_click(){
        window.location.reload(true);
    }
    //提交按钮事件
    function btn_submit_click(){
        postprocess = convertBoolValue('postprocess');
        isRedirect = convertBoolValue('isRedirect');
        homePageProcess = convertBoolValue('homepageprocess');
        homeProcess = convertBoolValue('homeProcess');
        isHeadimg = convertBoolValue('isHeadimg');
        displayLive = convertBoolValue('displayLive');
        displaySign = convertBoolValue('displaySign');
        autoCloseGuide = convertBoolValue('autoCloseGuide');
        noLoginProcess = convertBoolValue('nologin');
        reverse = convertBoolValue('reverse');
        sleepTime = convertNumValue('sleepTime');
        delayScriptRunTimes = convertNumValue('delayScriptRunTimes');
        sleepTimeWhenPageTurn = convertNumValue('sleepTimePage');
        reverseSleepTime = convertNumValue('reverseSleepTime');
        checkrate = convertNumValue('checkrate');

        if (postprocess){
            if (window.confirm('确认要更改设置？')){
                replaceStoredSettings();
                menuInitialize();
                window.location.reload(true);
            } else {
                menuInitialize();
            }
        } else {
            if (window.confirm('【重要】\n您禁用了后处理脚本，本脚本绝大部分功能将无法使用\n\n确认要更改设置？')){
                replaceStoredSettings();
                menuInitialize();
                window.location.reload(true);
            } else {
                menuInitialize();
            }
        }
    }
    function btn_reset_click(){
        if (window.confirm('确认要重置设置？')){
            storeDel("postprocess");
            storeDel("isRedirect");
            storeDel("sleepTime");
            storeDel("delayScriptRunTimes");
            storeDel("displayLive");
            storeDel("displaySign");
            storeDel("autoCloseGuide");
            storeDel("sleepTimeWhenPageTurn");
            storeDel("reverseSleepTime");
            storeDel("homePageProcess");
            storeDel("homeProcess");
            storeDel("isHeadimg");
            storeDel("groupPageProcess");
            storeDel("noLoginProcess");
            storeDel("reverse");
            storeDel("checkrate");
            window.location.reload(true);
        }
    }
    //将菜单中的bool值赋给变量
    function convertBoolValue(id){
        var i = document.getElementById('backrunner_i_'+id);
        if (i !== null){
            if (i.checked){
                return true;
            } else {
                return false;
            }
        }
    }
    //将菜单中的数值赋给变量
    function convertNumValue(id){
        var i = document.getElementById('backrunner_i_'+id);
        if (i !== null){
            return(parseFloat(i.value));
        }
    }
    //控制面板鼠标事件
    function cpOnMouseEnter(){
        try{
            var cp = document.getElementById('backrunnerJSSetting_root');
            cp.setAttribute('style','display:block;right:0;');
        } catch(e){
            console.error(e);
        }
    }
    function cpOnMouseLeave(){
        try{
            var cp = document.getElementById('backrunnerJSSetting_root');
            cp.setAttribute('style','display:none;right:0');
        } catch(e){
            console.error(e);
        }
    }

    //替换储存的设置
    function replaceStoredSettings(){
        storeSet("postprocess",postprocess);
        storeSet("isRedirect",isRedirect);
        storeSet("sleepTime",sleepTime);
        storeSet("delayScriptRunTimes",delayScriptRunTimes);
        storeSet("displayLive",displayLive);
        storeSet("displaySign",displaySign);
        storeSet("autoCloseGuide",autoCloseGuide);
        storeSet("sleepTimeWhenPageTurn",sleepTimeWhenPageTurn);
        storeSet("reverseSleepTime",reverseSleepTime);
        storeSet("homePageProcess",homePageProcess);
        storeSet("homeProcess",homeProcess);
        storeSet("isHeadimg",isHeadimg);
        storeSet("noLoginProcess",noLoginProcess);
        storeSet("reverse",reverse);
        storeSet("checkrate",checkrate);
    }
    //头图禁用
    function disableForumCard(){
        if (isHeadimg){
            try{
                var forumcard = document.getElementById('forum-card-banner');
                console.warn('贴吧页面精简: 正在精简头图');
                if (forumcard !== null){
                    if (forumcard.getAttribute("src")!==""){
                        forumcard.setAttribute("src","");
                        forumcard.setAttribute("style","height:180px !important;background-color:white !important;");
                    }
                }
            } catch(e){
                console.error(e);
            }
        }
    }
    //重定向
    function redirect(){
        var url = window.location.href;
        //?red_tag重定向
        var elements = window.location.search.toString().split('&');
        for (var i = 0;i<elements.length;i++){
            if (elements[i].indexOf('red_tag') !== -1){
                url = url.replace('&'+elements[i],'');
                url = url.replace(elements[i],'');
            }
        }
        //奇怪域名重定向
        if (url.indexOf('dq.tieba.com')!=-1){
            url = url.replace('dq.tieba.com','tieba.baidu.com');
        }
        if (url.indexOf('jump.bdimg.com')!=-1){
            url = url.replace('jump2.bdimg.com','tieba.baidu.com');
        }
        if (url.indexOf('jump2.bdimg.com')!=-1){
            url = url.replace('jump2.bdimg.com','tieba.baidu.com');
        }
        if (url.indexOf('?traceid=')!=-1){
            url = url.replace('?traceid=','');
        }
        if (url !== window.location.href){
            window.location = url;
        }
    }
    //倒序看帖按钮添加
    function reverseorder(){
        if (reverse){
            //判定当前状态
            var status = initialize_var('reverse_status',false);
            if (document.querySelector('#br_reverse') === null){
                var rightbtn = document.getElementsByClassName('core_title_btns')[0];
                var btnli = document.createElement('li');
                var btn = document.createElement('a');
                console.warn('贴吧页面精简: 正在创建倒序查看按钮');
                //判定是否为另一个帖子
                var lastpage = initialize_var('reverse_lastpage','');
                var currenthref = window.location.href;
                var currentsearch = window.location.search;
                var currentpage = currenthref.replace(currentsearch,'').replace('https://tieba.baidu.com/p/','').replace('http://tieba.baidu.com/p/','');
                if (currentpage!=lastpage){
                    status = false;
                }
                storeSet('reverse_lastpage',currentpage);
                storeSet('reverse_status',status);
                if (status){
                    btn.innerHTML = '正序查看';
                }else {
                    btn.innerHTML='倒序查看';
                }
                btn.setAttribute('id','br_reverse');
                btn.setAttribute('class','btn-sub btn-small');
                btnli.setAttribute('class','br_reverse_li quick_reply');
                btnli.appendChild(btn);
                rightbtn.appendChild(btnli);
                rightbtn.addEventListener('click',reverse_click);
                currenthref = window.location.href;
                reverse_contents();
            }
        }
    }
    //倒序看帖点击事件
    function reverse_click(){
        var status = initialize_var('reverse_status',false);
        if(status){
            console.log('click');
            //恢复正序
            storeSet('reverse_status',false);
            var btns = document.getElementsByClassName('pb_list_pager')[0].children;
            if (btns.length === 0){
                window.location.reload(true);
            }else {
                for (var i = 0;i < btns.length;i++){
                    if (btns[i].innerHTML == '1'){
                        //向首页跳转
                        window.location.href = btns[i].href;
                    }
                }
            }
        } else {
            //倒序
            storeSet('reverse_status',true);
            btns = document.getElementsByClassName('pb_list_pager')[0].children;
            if (btns.length === 0){
                window.location.reload(true);
            }else {
                for (var j = 0;j<btns.length;j++){
                    if (btns[j].innerHTML == '尾页'){
                        //向尾页跳转
                        window.location.href = btns[j].href;
                    }
                }
            }
        }
    }
    //翻转当前页内容
    function reverse_contents(){
        setTimeout(function(){
            var status = initialize_var('reverse_status',false);
            if (status){
                console.warn('贴吧页面精简: 正在翻转当前页内容');

                //获取当前的pn
                var search = window.location.search;
                var searchs = search.split('&');
                var pn;
                for (var child = 0;child<searchs.length;child++){
                    if (searchs[child].indexOf('pn=') !== -1){
                        pn = searchs[child].replace('?','').replace('pn=','');
                    }
                }
                var list = document.getElementById('j_p_postlist');
                var contents = list.children;
                console.warn(contents);
                if (contents.length == 1 && contents[0].id == "j_p_postlist"){
                    list = document.getElementsByClassName('p_postlist')[1];
                    contents = list.children;
                }
                console.warn(contents);
                //倒序
                for(var i = contents.length - 1; i >= 0; i--) {
                    list.appendChild(contents[i]);
                }
            }
        },reverseSleepTime);
    }
    //自动收起指引
    var isAutoCloseGuideSet = false;
    function closeGuide(){
        if (autoCloseGuide && !isAutoCloseGuideSet){
            var topContent = document.getElementsByClassName("top_content");
            var topContentMain = document.getElementsByClassName("top_cont_main");
            if (topContent.length>0 && topContentMain.length>0){
                topContent[0].setAttribute("class","top_content top_content_closed");
                topContentMain[0].setAttribute("style","display:none;");
                isAutoCloseGuideSet = true;
            }
        }
    }
    //打折卡等弹框屏蔽
    function removePopupModal(){
        var dialog = document.getElementsByClassName('dialogJ');
        var dialogmodal = document.getElementsByClassName('dialogJmodal');
        for (var i = 0;i<dialog.length;i++){
            dialog[i].parentNode.removeChild(dialog[i]);
            if (dialog[i].innerHTML.indexOf('确定不再关注' != -1)){
                continue;
            }
        }
        for (i = 0;i<dialogmodal.length;i++){
            dialogmodal[i].parentNode.removeChild(dialogmodal[i]);
        }
        setTimeout(function(){
            var dialog = document.getElementsByClassName('dialogJ');
            var dialogmodal = document.getElementsByClassName('dialogJmodal');
            for (var i = 0;i<dialog.length;i++){
                dialog[i].parentNode.removeChild(dialog[i]);
            }
            for (i = 0;i<dialogmodal.length;i++){
                dialogmodal[i].parentNode.removeChild(dialogmodal[i]);
            }
        },5000);
    }
    //清理首页动态内的广告 *20181022
    var indexADEvent_a = false;
    var indexADEvent_scroll = false;
    var indexADEvent_tag_hot = false;
    var indexADEvent_tag_personal = false;
    var windowTempScrollTop = 0;
    function bindCleanIndexADEvent(){
        var btn = document.getElementById('btn_more');
        var a = btn.children[0];
        if (!indexADEvent_a){
            console.log("贴吧页面精简: 已绑定首页动态广告清理的按钮点击事件");
            a.addEventListener('click',function(){
                setTimeout(function(){
                    cleanADinIndex();
                },sleepTime);
            });
            indexADEvent_a = true;
        }
        if (!indexADEvent_scroll){
            console.log("贴吧页面精简: 已绑定首页动态广告清理的滚动事件");
            document.onscroll = function(){
                if (document.documentElement.scrollTop - windowTempScrollTop > 300){
                    console.log("贴吧页面精简: 滚动触发，正在清理动态内的广告");
                    cleanADinIndex();
                    windowTempScrollTop = document.documentElement.scrollTop;
                }
            }
            indexADEvent_scroll = true;
        }
        if (!indexADEvent_tag_hot){
            return;
            var tag_hot = document.getElementById('j_remen_nav');
            tag_hot.addEventListener('click',function(){
                clearScrollTopTemp();
            });
            indexADEvent_tag_hot = true;
        }
        if (!indexADEvent_tag_personal){
            var tag_personal = document.getElementById('nav-personal');
            tag_personal.addEventListener('click',function(){
                clearScrollTopTemp();
            });
            indexADEvent_tag_hot = true;
        }
    }
    function clearScrollTopTemp(){
        console.log("贴吧页面精简: 清理滚动高度缓存");
        windowTempScrollTop = 0;
    }
    function cleanADinIndex(){
        var ads = document.getElementsByClassName('home-place-item');
        var count = 0;
        for (var i = 0;i<ads.length;i++){
            var extinfo = ads[i].getAttribute('data-ext_info');
            if (typeof extinfo != 'undefined'){
                ads[i].parentNode.removeChild(ads[i]);
                count++;
            };
        }
        console.log("贴吧页面精简: 清理了"+count+"条动态内的广告");
    }
    // 修复关注按钮
    function fixFocusButton(){
        $(document).on('mousedown', '.islike_focus' ,function(){
            console.log('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
            setTimeout(function(){
                window.location.reload();
            }, 100);
        });
    }
   function cleanAD(){
        var ads = document.querySelectorAll('.clearfix.j_feed_li.home-place-item');
        var count = ads.length;
        addCss(`
        .clearfix.j_feed_li.home-place-item {
          display:none;
          visibility: hidden;
        }
        `)
        console.log("My贴吧页面精简: 清理了"+count+"条动态内的广告");
    }
    function addCss (style) {
        let styleNode = document.createElement('style');
        styleNode.type = "text/css";
        styleNode.innerHTML = style;
        var head = document.head || document.documentElement;
        if (head){
            head.appendChild(styleNode);
        }
    }
    //旧版首页专属，新版首页没有这些节点；document-start 下还要等 body 出现
    waitForBody(function(){
        if (!isNewTieba()){
            cleanAD();
        }
    });
})();
