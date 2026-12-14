// ==UserScript==
// @name         Terran Legacy Campaign (new account)
// @namespace    tl-clone-research
// @version      100
// @description  For the SECOND Chrome profile only. Loads the campaign bot from Documents\Terran Legacy\bot\terran-legacy-bot-campaign.js and switches campaign mode on: a brand-new account then plays itself from Recruit to Corporal and records everything.
// @match        *://netnexus.com/*
// @match        *://*.netnexus.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @require      file:///C:/Users/YOU/Documents/Terran%20Legacy/bot/terran-legacy-bot-campaign.js
// ==/UserScript==
//
// Do NOT install this in the Chrome profile that plays the main account.
// The bot itself is in terran-legacy-bot-campaign.js, read from your disk on every page. It only runs on netnexus.com.
// Needs Tampermonkey's "Allow access to file URLs" switch (chrome://extensions > Tampermonkey > Details).
// The line below is all this script does: it tells the bot that this browser profile runs the campaign.
try { localStorage.setItem("tl-campaign-on", "1"); } catch (e) {}
