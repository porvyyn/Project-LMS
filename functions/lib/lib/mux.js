"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMuxVideo = getMuxVideo;
const mux_node_1 = __importDefault(require("@mux/mux-node"));
let muxVideoInstance = null;
function getMuxVideo() {
    if (!muxVideoInstance) {
        const mux = new mux_node_1.default(process.env.MUX_TOKEN_ID, process.env.MUX_TOKEN_SECRET);
        muxVideoInstance = mux.Video;
    }
    return muxVideoInstance;
}
//# sourceMappingURL=mux.js.map