// ==UserScript==
// @name         Terran Legacy Levelling (second account)
// @namespace    tl-clone-research
// @version      100
// @description  For the SECOND Chrome profile only. Loads the levelling bot from Documents\Terran Legacy\bot\terran-legacy-bot-level.js and switches level mode on: the account buys the Seige Tank Armor, promotes itself to Staff Sergeant and then farms money.
// @match        *://netnexus.com/*
// @match        *://*.netnexus.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @require      file:///C:/Users/YOU/Documents/Terran%20Legacy/bot/terran-legacy-bot-level.js
// ==/UserScript==
//
// Do NOT install this in the Chrome profile that plays the main account.
// The bot itself is in terran-legacy-bot-level.js, read from your disk on every page. It only runs on netnexus.com.
// Needs Tampermonkey's "Allow access to file URLs" switch (chrome://extensions > Tampermonkey > Details).
// The lines below are all this script does: they tell the bot that this browser profile runs level mode
// (and that the old campaign is over).
try { localStorage.setItem("tl-level-on", "1"); localStorage.removeItem("tl-campaign-on"); } catch (e) {}
