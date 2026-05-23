const RAW_AD_PATTERNS = [
  "*://www.google-analytics.com/*",
  "*://analytics.google.com/*",
  "*://googletagmanager.com/*",
  "*://www.googletagmanager.com/*",
  "*://googletagservices.com/*",
  "*://doubleclick.net/*",
  "*://*.doubleclick.net/*",
  "*://adservice.google.com/*",
  "*://adservice.google.de/*",
  "*://pagead2.googlesyndication.com/*",
  "*://stats.g.doubleclick.net/*",
  "*://yt3.ggpht.com/ytc/*",
  "*://fonts.googleapis.com/*",
  "*://fonts.gstatic.com/*",
  "*://googleapis.com/*",
  "*://gstatic.com/*",
  "*://cdn.adx1.com/*",
  "*://intelligenceadx.com/*",
  "*://adsco.re/*",
  "*://mc.yandex.com/*",
  "*://mc.yandex.ru/*",
  "*://bvtpk.com/*",
  "*://my.rtmark.net/*",
  "*://b7510.com/*",
  "*://gt.unbrownunflat.com/*",
  "*://im.malocacomals.com/*",
  "*://users.videasy.net/*",
  "*://nf.sixmossin.com/*",
  "*://realizationnewestfangs.com/*",
  "*://acscdn.com/*",
  "*://lt.taloseempest.com/*",
  "*://pl26708123.profitableratecpm.com/*",
  "*://preferencenail.com/*",
  "*://protrafficinspector.com/*",
  "*://s10.histats.com/*",
  "*://weirdopt.com/*",
  "*://static.cloudflareinsights.com/*",
  "*://kettledroopingcontinuation.com/*",
  "*://wayfarerorthodox.com/*",
  "*://woxaglasuy.net/*",
  "*://adeptspiritual.com/*",
  "*://www.calculating-laugh.com/*",
  "*://amavhxdlofklxjg.xyz/*",
  "*://7jtjubf8p5kq7x3z2.u3qleufcm6vure326ktfpbj.cfd/*",
  "*://5mq.get64t9vqg8pnbex1y463o.rest/*",
  "*://usrpubtrk.com/*",
  "*://adexchangeclear.com/*",
  "*://rzjzjnavztycv.online/*",
  "*://tmstr4.cloudnestra.com/*",
  "*://tmstr4.neonhorizonworkshops.com/*",
];

function parsePattern(pattern) {
  const match = pattern.match(/^\*:\/\/([^/]+)(\/.*)$/);
  if (!match) return null;

  const [, hostPattern, pathPattern] = match;
  const wildcardHost = hostPattern.startsWith("*.");
  const host = wildcardHost ? hostPattern.slice(2) : hostPattern;
  const pathPrefix = pathPattern.endsWith("*")
    ? pathPattern.slice(0, -1)
    : pathPattern;

  return {
    wildcardHost,
    host: host.toLowerCase(),
    pathPrefix,
  };
}

const COMPILED_RULES = RAW_AD_PATTERNS.map(parsePattern).filter(Boolean);

function hostMatches(hostname, rule) {
  if (rule.wildcardHost) {
    return hostname === rule.host || hostname.endsWith(`.${rule.host}`);
  }
  return hostname === rule.host;
}

function pathMatches(pathname, rule) {
  return pathname.startsWith(rule.pathPrefix);
}

export function isBlockedUrl(url) {
  if (!url || typeof url !== "string") return false;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname || "/";

  return COMPILED_RULES.some(
    (rule) => hostMatches(hostname, rule) && pathMatches(pathname, rule),
  );
}

export function getAdBlockerInjectedScript() {
  const rulePayload = JSON.stringify(COMPILED_RULES);

  return `
    (function () {
      const RULES = ${rulePayload};

      function parseUrl(value) {
        try {
          return new URL(String(value), window.location.href);
        } catch {
          return null;
        }
      }

      function isBlocked(value) {
        const parsed = parseUrl(value);
        if (!parsed) return false;
        const hostname = parsed.hostname.toLowerCase();
        const pathname = parsed.pathname || "/";

        return RULES.some((rule) => {
          const hostMatch = rule.wildcardHost
            ? hostname === rule.host || hostname.endsWith("." + rule.host)
            : hostname === rule.host;
          return hostMatch && pathname.startsWith(rule.pathPrefix);
        });
      }

      function removeNode(node) {
        if (node && node.parentNode) {
          node.parentNode.removeChild(node);
        }
      }

      function scrubTree(root) {
        if (!root || !root.querySelectorAll) return;
        const selectors = [
          "iframe[src]",
          "script[src]",
          "img[src]",
          "video[src]",
          "source[src]",
          "link[href]",
          "a[href]",
        ];

        selectors.forEach((selector) => {
          root.querySelectorAll(selector).forEach((node) => {
            const url = node.getAttribute("src") || node.getAttribute("href");
            if (isBlocked(url)) removeNode(node);
          });
        });
      }

      const originalOpen = window.open;
      window.open = function (url) {
        if (isBlocked(url)) return null;
        return originalOpen ? originalOpen.apply(this, arguments) : null;
      };

      const originalFetch = window.fetch;
      if (originalFetch) {
        window.fetch = function (input, init) {
          const candidate =
            typeof input === "string" ? input : input && input.url ? input.url : "";
          if (isBlocked(candidate)) {
            return Promise.reject(new Error("Blocked by AeroStream ad blocker"));
          }
          return originalFetch.call(this, input, init);
        };
      }

      const OriginalXHR = window.XMLHttpRequest;
      if (OriginalXHR) {
        const originalOpenXhr = OriginalXHR.prototype.open;
        OriginalXHR.prototype.open = function (method, url) {
          if (isBlocked(url)) {
            this.__aerostreamBlocked = true;
            throw new Error("Blocked by AeroStream ad blocker");
          }
          return originalOpenXhr.apply(this, arguments);
        };
      }

      document.addEventListener(
        "click",
        function (event) {
          const anchor = event.target && event.target.closest
            ? event.target.closest("a[href]")
            : null;
          if (anchor && isBlocked(anchor.href)) {
            event.preventDefault();
            event.stopPropagation();
          }
        },
        true
      );

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType !== 1) return;
            const url = node.getAttribute && (node.getAttribute("src") || node.getAttribute("href"));
            if (url && isBlocked(url)) {
              removeNode(node);
              return;
            }
            scrubTree(node);
          });
        });
      });

      observer.observe(document.documentElement || document.body, {
        childList: true,
        subtree: true,
      });

      scrubTree(document);
      true;
    })();
  `;
}

