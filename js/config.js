// Live-session network settings.
//
// Devices connect directly to each other. That works when both are on the same
// Wi-Fi (and on many home networks even when they aren't), but some networks,
// such as phones on cellular data or guest/school Wi-Fi, need a relay (TURN) server.
// To add one later, list it here. Example for a Metered / Open Relay account:
//
//   export const EXTRA_ICE_SERVERS = [
//     { urls: 'turn:standard.relay.metered.ca:443?transport=tcp', username: '…', credential: '…' },
//   ];
//
// The relay only passes along encrypted data; it can't read the worksheets.
export const EXTRA_ICE_SERVERS = [];
