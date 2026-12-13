// ==UserScript==
// @name         Terran Legacy Recorder + Autoplayer
// @namespace    tl-clone-research
// @version      100
// @description  Loads the bot from Documents\Terran Legacy\bot\terran-legacy-bot.js each time a game page opens, so the bot can be updated by replacing that file (no reinstall).
// @match        *://netnexus.com/*
// @match        *://*.netnexus.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @require      file:///C:/Users/YOU/Documents/Terran%20Legacy/bot/terran-legacy-bot.js
// ==/UserScript==
//
// This script has no code of its own: everything is in terran-legacy-bot.js, read from your
// disk on every page (Tampermonkey doesn't cache local files). It only runs on netnexus.com.
// Needs Tampermonkey's "Allow access to file URLs" switch (chrome://extensions > Tampermonkey > Details).
