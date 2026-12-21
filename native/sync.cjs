// Select WNE's existing synchronous compile path on this Metal driver. Do not intercept getError or change any shaders.
const { chromium } = require("../.local/native/platform/node_modules/playwright");
const launch = chromium.launch.bind(chromium);
chromium.launch = async (opts) => {
  const b = await launch(opts),
    newPage = b.newPage.bind(b);
  b.newPage = async (options) => {
    const p = await newPage(options);
    await p.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype;
      const get = proto.getExtension;
      proto.getExtension = function (k) {
        return k === "KHR_parallel_shader_compile" ? null : get.call(this, k);
      };
    });
    return p;
  };
  return b;
};
