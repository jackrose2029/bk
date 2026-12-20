// Produced by Jack Orville Rose Jr.
// Manufacturing Point — runs after every other script (including the 3D world module).
// 1) marks the page ready and replays a start-screen click made while the code was still loading;
// 2) preloads the Lessons Learned and Tycoon modules in the background so those modes open instantly.
(function(){'use strict';
window.__mpReady=true;document.documentElement.classList.add('mp-loaded');
document.querySelectorAll('#kp-start .mp-wait').forEach(function(b){b.classList.remove('mp-wait');});
var q=window.__startQ;window.__startQ=null;
if(q){var b=document.getElementById(q);if(b)setTimeout(function(){b.click();},0);}
function preload(){['ll.js?v=13','tycoon.js?v=5'].forEach(function(h){if(document.querySelector('link[rel=modulepreload][href="'+h+'"]'))return;var l=document.createElement('link');l.rel='modulepreload';l.href=h;document.head.appendChild(l);});}
if('requestIdleCallback' in window)requestIdleCallback(preload,{timeout:4000});else setTimeout(preload,1500);
})();
