// Live-session network settings.
//
// Devices connect directly to each other when their networks allow it. When they
// can't (a phone on cellular data, guest or school Wi-Fi), a relay (TURN) server
// passes the connection along. The relay only forwards encrypted data; it can't
// read the worksheets.
//
// Kite uses Metered's Open Relay (currently the free trial: 500 MB a month, then it pauses until the next month; no card, no charges). The app name and API key
// come from the Metered dashboard. They're visible to anyone who opens the site, which
// is how Metered expects browser apps to use them; the worst case is someone else
// using up the monthly relay allowance.
export const METERED_APP = 'kite-worksheets';
export const METERED_API_KEY = 'a65a5ba0f42c8bb3344ebfaac84d32ef7771';

// Any other relay servers, in RTCPeerConnection iceServers format.
export const EXTRA_ICE_SERVERS = [];
