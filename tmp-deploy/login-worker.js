var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/config.ts
var PROVIDERS = ["github", "google"];
function required(env, ...names) {
  for (const name of names) {
    const value = env[name]?.trim();
    if (value) {
      return value;
    }
  }
  throw new Error(`missing_env_${names[0]}`);
}
__name(required, "required");
function readLoginConfig(env = process.env) {
  const providers2 = (env.OCTOTEK_OAUTH_PROVIDERS ?? "").split(",").map((p) => p.trim().toLowerCase()).filter((p) => PROVIDERS.includes(p));
  return {
    publicUrl: (env.OCTOTEK_PUBLIC_URL ?? "").trim().replace(/\/+$/, ""),
    supabaseUrl: required(env, "SUPABASE_URL").replace(/\/+$/, ""),
    supabaseAnonKey: required(env, "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY"),
    supabaseServiceRoleKey: required(env, "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"),
    codeSecret: required(env, "OCTOTEK_CODE_SECRET"),
    clientId: env.OCTOTEK_CLIENT_ID?.trim() || "octotek-desktop",
    shareUrl: (env.OCTOTEK_SHARE_URL ?? "https://share.octotek.io").trim().replace(/\/+$/, ""),
    oauthProviders: [...new Set(providers2)]
  };
}
__name(readLoginConfig, "readLoginConfig");

// src/logo.ts
var OCTOPUS_PATH = "M293 598.98C277.1 598.17 272.24 597.08 261.5 591.95C248.03 585.5 238.7 576.29 232.32 563.13C219.72 537.14 227.31 506.06 248.72 496C258.67 491.32 266.76 492.36 272.38 499.04C276.08 503.44 275.77 507.38 271 516.38C268.8 520.53 267 525.05 267 526.43C267 530.04 272.44 535.8 276.58 536.58C285.53 538.26 292.77 533.3 298.61 521.47C303.17 512.25 304.19 501.46 301.61 489.85C296.09 465.03 280.76 453 254.66 453C235.19 453 217.7 462.01 202.57 479.82C195.2 488.5 192.28 493.36 173.31 528.5C165.89 542.25 156.95 557.83 153.44 563.12C137.52 587.13 116.22 599 89.01 599C64.07 599 43.19 590.09 24.53 571.5C14.24 561.24 9.65 554.65 5.33 543.96C-5.15 518.03 0.83 487.37 19.74 470.01C31.9 458.85 48.08 453.58 63.36 455.81C73.51 457.29 84.32 462.27 89.93 468.04C97.38 475.72 103.13 492.09 101.49 500.93C100.69 505.24 95.53 515.21 92.83 517.65C91.15 519.17 90.75 519.22 89.95 517.96C89.45 517.16 89.02 515.7 89.02 514.72C88.99 511.57 85.99 505.6 82.7 502.13C72.5 491.38 54.78 493.11 48.22 505.5C47.25 507.34 46.63 511.01 46.62 515C46.59 526.91 54.53 539.17 65.86 544.72C70.67 547.08 72.75 547.49 80 547.49C93.72 547.5 97.94 544.72 115 524.5C130.85 505.72 143.18 481.69 155.5 445.57C158.89 435.65 159.19 433.9 158.79 426.57C158.1 413.99 155.37 409.42 138.44 392.53C124.11 378.23 117.89 370.26 113.16 360.17C110.93 355.43 110.5 353.11 110.5 346C110.5 334.57 113.45 328.48 124.18 317.76C130.42 311.52 132 309.35 132 306.99C132 305.36 127.56 292.2 122.13 277.76C105.48 233.47 98.51 210.43 93.81 184.09C91.89 173.34 91.56 167.92 91.53 147C91.5 119.76 92.91 109.35 99.16 90.67C113.7 47.25 147.25 18.11 197.32 5.42C237.93 -4.88 276.32 -0.1 311.21 19.59C349.04 40.93 369.13 67.82 377.06 107.7C379.8 121.49 380.85 153.12 379.05 167.66C377.1 183.46 373.08 206.66 370.33 217.99C367.83 228.28 357.3 258.04 345.13 289.19C341.76 297.82 339 305.85 339 307.04C339 308.42 341.98 312.12 347.31 317.35C358.58 328.41 360.47 332.44 360.49 345.5C360.5 354.48 360.21 356.09 357.65 361.31C354.4 367.92 346.91 377.63 335.5 390C320.2 406.58 315.47 416.9 315.54 433.5C315.58 442.9 315.91 444.46 320.95 459.39C334.9 500.7 354.89 528.91 378.51 540.64C387.67 545.18 388.81 545.5 395.91 545.48C405.07 545.45 409.4 543.49 416.09 536.34C422.92 529.04 426.36 521.09 426.41 512.5C426.46 504.18 424.3 499.31 418.07 493.68C414.64 490.58 413.28 490 409.47 490C403.41 490 398.8 492.07 395.77 496.14C392.28 500.84 390.99 505.23 390.3 514.75C389.92 519.95 389.28 523 388.55 523C386.48 523 380.14 515.6 377.86 510.5C376.2 506.82 375.62 503.65 375.64 498.5C375.77 470.36 402.02 450.38 429.47 457.53C438.08 459.78 444.41 463.61 450.83 470.48C462.38 482.83 470 503.39 470 522.23C470 557.08 445.88 587.46 411.04 596.49C407.49 597.41 398.04 598.56 390.04 599.05C373.54 600.07 313.33 600.02 293 598.98ZM198 366.59C198 364.77 194.39 360.79 183.34 350.47C175.27 342.93 167.1 336.1 165.17 335.3C154.15 330.69 142 337.72 142 348.7C142 353.16 146.57 361.01 150.76 363.76C153.16 365.33 179.79 368.58 192.75 368.88C197.67 368.99 198 368.85 198 366.59ZM315.5 366.88C325.14 364.21 329.77 357.05 329.15 345.74C329.06 344.14 327.56 341.4 325.59 339.25C322.28 335.64 321.93 335.51 314.34 335.18L306.5 334.83L291.5 348.27C274.31 363.66 272.56 365.48 273.46 366.94C274.36 368.39 310.23 368.34 315.5 366.88ZM145.45 234.08C145.76 233.58 144.47 225.14 142.58 215.33C136.66 184.53 133.39 151.51 134.52 134C135.8 114.29 140.31 95.25 146.7 82.62C148.86 78.35 148.98 77.56 147.71 76.28C146.44 75.01 145.43 76.18 139.6 85.66C128.51 103.73 124 121.81 124 148.3C124 165.1 125.69 178.66 130.06 197C133.91 213.1 135.41 217.8 139.75 227.25C143.2 234.75 144.25 236.02 145.45 234.08Z";
var ICON_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAfX0lEQVR42u2deZBc13Xef+fe914v07NjHxALCZIgKO6mKMmyKVKUaEkhJVFhYlpOIrmspBRbrpTLdhRXnMRxrMS2LJuRZZdjp2SFiqWIkiVSpmxRC0WLshYuIriD4AKAAIgBMPtML++9e0/+eK8HPYPBRmIG02Dfqlc90zPd/fqe75zznXPPPVdY2iEn+P21OvQEvy+ZQBbjvVsfBTAtP3cAcETgzcu3/MwCj8saAE2hai5o2yJwD6SA68j7uMMCQT5vTUC4/FHmgWNZAGC+hje/gAcaLTdb7uvrW1mpVFY759YBK4ABoAKURCT03r8mLIIxRlU1AWrANDAKHLbW7p+enh4eHx8/BFRb5rWQA6KpQHq6LIOcJo2XFtQ2cuEX161bdxHwRhG5CrhEVc8zxnQDoUjH+s/xAaoAifd+SkSeBx5X1YeB7+/fv/9poJ7Pb6HFmuqrtQjyKgVPLvgwR6yuWbPmImvtzar6PmPMRSJSab7Ie7+Qz9PXuOxlPicyxrQCY9p7/7SIfMk5d/eBAweezv+vDCQ5EHilcymv4oabaIyBZM2aNVdba39JRG4WkX5VbaLaLQCajvofPxpoFaYVEUQEVR1T1budc586cODAg7niRS1W95RBIK9A+E1yFwHTa9as2RgEwW+q6r8yxhRyLXcdpr8oEYI1xuC9b4jIZ9I0/diBAwd25zwqbiGLJw0C+wq0PsxfN7N+/fr3i8jnjDHXqWqgqm6BUK8zTo+LMJlHUA+ExpirROTW3t7e4cnJyYdbiKKeinLbU7ASJtd6AIaGhj5hjPk9oEdV0/zvpiP0RQeDyblBKiJ9InJLd3f34NTU1DdaOFnTCsjJCve4UUtLKOJ6e3vL3d3dnzXGvNM55zpCP+PuwVtrrff+a1NTUz8/MTFRzRW70ZJHeMUAaDX7smHDhqL3/ksicp33PsnR1hH+mQdBaowJVfU+Y8z79uzZU8+fT07ECcxJEj67fv160jS9Ixd+2gRFZ/6XhVsIvfepiFyXpukd69evb7p3eyILbU6CeBSBGe/9x6y178qFH3TmfdmNwHuf5jL6GDCTy+64hNyewO8X81Dvn1prP56zfNvR/OVrDVTVGWPeUC6Xn5qenn4UKM1LFp0QAK1+XwcGBlZFUfR5Eek/CbfRGWfeHSAiRkReH4bhnbVarZrLzJ+sBWj6/QIw09fX99vGmHd4790p5A0648xbgQFjjExPT9+TW4H5i0gLRgHSEu+7/v7+C8vl8gOq2n0qyYXOWBaRASIyVa1W3zw2NrYjV954flRgjkH+QiAplUofEpEejqxFd0b7uAIvIj2lUulDeTgYLkQGzQLCD4Ckt7d3E3CrZis6Hb/ffsPksrs1l2Vr3kaOB4AQqJdKpRuNMWvyN+lof3tyATXGrCmVSjeS1ROExwNAa/gXicjNufC1M5ftywVUVUXk5pzXyXyZmwUSP8ng4OAmY8yVqiod89/2bkCMMVcODg423cCcxNB8FxAAsYhcDqzukL+zgwwCq3OZxsxbv5lvASygURRdntfsdcz/WeAGRIQoii7P5WlbLUAwDy0KFFT1srNPFQQj2SOAZ7ZkDeb/TRV/lmE/l2mBeXUCCwGgG9iST07bm38rGdgT75h2KYl6DBAYQyg2s5GqJOpI84CnaCxlEyAiOG17KEguyy25bGvzAdBKAN3AwMCgMaavBRRtKniDV89E2sCpsjrq4ie6V3Np90rOL/ezvtBFny1gRYjVcSips6s2xVMzh3ho6iA7q+Ok6ukOIkIxpOrbmQdgjOkbGBgYHB0d3d1KBIOWfzKAs9YOAl1HzGOb0V4RUBhL6nTZgLcPbOK9K8/jTX1DbCp0gwmaNpHZ1LgKmFwPVBlP6zwyOcznD+7ga4dfYCSp0R8UQTJr0YbmHxHpymX7YgsPmOMCDNnGhAFVLbVjAigQQ9WlpN7zvlUX8G/XX8bru1eDseBSvE9Rl8xygjnDaW7qhT6xXD+wgesHN/H49EFu3/MIXxzeQWAMZRO2mzVouvaS934gjwrChThAk/X3toQP0k7CH0sbnFfs4b+ffy3vWLEZ1OPTBHUxIoJB4Jg7kqRlEhSfxoBySXmQv9z2M9yy8nz+w3P380Jtkv6w2G4gaKbze+dHdkdVi1hry+0WAobGMJLUuaH/HL5+5a28Y8W5+KSOTxOMCFZMJvxTUBmbv867BJ/UeOfKc7n3yn/GO1Zs5nBSI5C2yo+piGCtLc/7mjI/EaTe+2K7mf2RuM7NKzbz+UtvYnVYIE1qGDEZHzgNnMKIIU3qrA4K/PXrbuKDa7Yx0n4gIJetcpzFIPINHm0T4k2lMVf3rOYvtv0MBVW8SxdFMIEYvE+xPuGTF72Nd684j9G03jYgyLfqBfP9nTmmI2wDZpOqpxIEfGrrW6nYEO89IgZdJO9lxGSM2js+ufWtnFfqo+qSU3IvyyUsPBYA2gYEVgwTSYNfGrqCbd2rSdMGJt9EKSZYNApjRPA+ZTDq4j9vfgMNdbTRTvej7rQtV/oMQs2nbC738otDl6BpnIV1JuCF+hSPTB0EE7JYrsyKwSd1bl65hTf1rmMqTfKMYzvOZZsme2ZczC0rz2dFoRvvUwRwInxq3/Yc67KoYYyiBCbg59dsJVF3dF6hA4DFG06Vkom4acW5qDo8igmL3HXwWWaSmCv71+Nyl7BotlQEXMK1fRtYE3XRyEHYAcASmP+6T9lS6uGirkHEJRgMXpVP73uCtw5uRP3i57AMglfH+mKFSysrqHm3qIDrAKDF/Ne943WVQbqDIol6rA14sTrK3sYkb+pbi/gkS+0vdlytijEB2yorSNW3pRtoSxegKOeV+jM/rwo24JHJYSITMhRVwC+NMJqfsLnU27bLpqYdhW+AoWL37DNgeXT6ECujEphgaVfsVFkblbEii5Z/WMwRHCdrtEwBkPnflUERtLmqp7xUn2DAFnL2vzQLmc3P7rURFsF7bTsQtKEFyADQZcOWZI9nPI0pWHtG7igUi8G0pQVoPw6gC+xv0iw0TM+Q1Wrn/fLtBwDJCjrrOrflcMFYZnwyh5wt1Q0lNItIO1HAkvjdVD1jaeOIvxehPywynjRAl66OJftsw3BcI/ZuSULPDgDILMBwXKW18eg5hR5G4hp4x1L3IX6pPoVDO3mApYTB3toks7UN6rm4a4Bx16Cal3/pkliAJgAmadfRlnmAQITna+Oo5ulXdVzUNYD3npfjWl7otPgQyD7bs6s2gUU6UcAS5V2IjGVnbZzRuE6QV/xuKvUxEBR5vjYJxrLYAUEWjhqm0wa7G5NES/CZHQDk/r8glv2NaV6sjYEJSLyjEpXY0jXAjpnDYOyib+1SVTCGlxsz7GvMZADoWIAlirvFMONSfjg5DLMlYMKb+4d4cnpkSUJBBTCW56qjjCd1AqQtt5C17WKQFeH+8ZdAPVYMuIR3DW5mPG1QjxvZc4sOAeH7kweyCKBTEbSEbkCVkgl4ZPIge+uTWBvgXcy55X6uHziHw/EUGLOoGmnEkKYx3xvb17bmH9pwMaipe5FY9tWn+O7YXm5b9zrUpeBSfnHtxaj6fEl4cYZTxQYRD43v48fTBymbgNT7jgVY6oSQIPzt4RdAfV6anS0VL7b5FxSM5W8PPc+MS7BtvIu+bQHg1FOxIQ+M72NPdRyxwZKYYQWMWGYaVf5uZBddJmzLHcNtDwAlywcMN6rcM7oLTIhbAkF49RCEfGdiL89WxyjZsK27ibR1BzBFCY3hroM7SVy8BMz/iBP48vBOnPq2b6HS1gBwqlRsxI8mh3ls6iBiF9ccK4o1AXurY3xzbA8VGy2J1ekA4DjDijDjEr548NmWpNDihZ/YkK8cfp4DbZz9O6sA4FXpMgFfH9nFeFzFil0UkWge+9dcwpeHdxKJbWvyd9YAwJG5gSdnRvje2F4IwoyoLQLQxIY8NnGAH0weoCeIzopWcm0PgECECddgS7GPLV0DqE8XpTDDCKh3bCz38RM9qxlL269BxFkHACNCzaWcU6jwlSvey4VdA6hzc7T21fpon2dFVTMArIlK3HX5LVzbv4HJtNG2u4LbHgCSs3IF/nTrDZxfWUGa1jHGYIKIFDBhARHziny15p1ETVhAbIgJCxiT9QzqCyL+bOsNDIQlYu/bdmdwWwPAiDCdJvxU3xA/PbABlxPAmiofffZ+Xv/g5/jVHd9mwjuMDXCnwAs0r++TsMDtux7ihke+yK/tuI/RNMaYgDSps7Hcz42DG7NUcBtbgaB9LYAQe8eWcj8qhlSVQlTkr/c8wu/t+iGDUZnbdz/M9smD/L9Lb2JFWMKdRLIo2/BpSMXya898i0+99GPKJuRbh19gdVji1899I84lGGBjsfuUgNU2AFjuq4EAHo8R4UA8g6jPjjNTJRSDEUMklqFChR+M7+fdj36ZOy9/D+uiCpo2jrl2ryjGBtRU+dATX+NLwztYF3VhxTCdxtR8CiKzbVX3N6rZq9pgvs46F5DF/yH/OL6PffVJrA1xSZ1/vnYbH1z3OmKfUvMpBWP5x9G9/PQP7uCJ6UPH3DyqKCqGvXGVn3no8/zfvduJxHI4rvNyY5qretfwgbwdTWAs4/EM943uocuGuDYOB9vWBSjZbqADjRk+vush/ujit+Pr0xSw/OXWG/itzdcwmjY4GNeYSGOerY4ymdSOWzJuRPAu5QNDl/LLG36CRB1GDBUb8ubedfSFRdK0QVCo8PEd9/F8bZyBsNTWbqCtzwBO1dMfFvmLfY9xTd9afnbdJSSNaUJj2VjqZaPIkV6YYsEn4JIFO3kIAt6xodTDByuXM7fEV8GlJGmdsFDhSy8/xe17HqYvLJydHKDdRsmE/PLT32QwLPO2leeSxlWs11yGOntcphU5QcgmqE/xeUPpVnAonjAq88DIbj789DcomiB/vrMWcMa5QGgys/7+x77KPQd3EoSljM3nbV6tGAIxJxWvC1mP4NYLwAYFHpsc5rbHv0qqntCYzlrAchlONV+Za4LgOWxQOC0CUkCMYTxt8AtP/j1jSYOSCdp+GfisAsARS5Bp+Uee+Sb76lOIDV71go1XjwQF/mT3I2yfOkh/mDWmOlvGWXUmYLNAZG9jii8c2IGY4FXF5wpYY5lsVPnS8E4qNiL1/qw6R++sOxTSo1iEp2ZGeLUbRFUVxLK3PsHeeIrIBG1P+toSAEe1hDkhCKAShCf1KkWzY+Ly6yjxilBzCYn3ZwHnb6MwMDu1w+BRnM88eWCykz/ccZZ5szZywpv7hk7IGSBr9CjW5suLCt7hvUPENI/QoD8sUbYBab7/QI8bQQg+B5XJj6lxuny7hy1LAFgREvWMxTUKxtAbFBCESdeg6lJ6gwKhMUcxcQEa3rGx2MO1/evzpI9ZkNiZIAIxHKpPsrM2yYxL6AkKXFDqpb9QARejXlHvGCr1sLU8wIOTw3QfI/VrRYi9ZyyJKRpLwViqPqXmUnqCApHJFqxkuQPAe39GFzcCMUwmDXqDAr+y4UrevmIz55W6MRh2N6a49/Au/s/+J5hMY8o2nJOJs2KYSmNuW72VFcVuXFw7avXPqWKjEtsnDvDHux/mu2N7GYmrOLKFpMGozHtWbeE3N7+BPhuSuIRC1MX1Axv57tg+uu3Rbeizk0saDIYlPnzOZfz0wAbWBEUOJQ3uH3uJz+x/nMNJnR4bndHDpvwC29eWlQUIJIu3r+lZw59c/HYu7l4F3kPeEWxTuY9rBzfzs+u28S+2f5UXaxOUzJFQz6MUjOXWNRcu2C7Wo9iwwJ/ufoTf2vldpl1Ml42ITIBIRvpG4ip/8OKPeHTyIF+6/N2UjQWfctOKzfzx7gePSv02j625onsV//uSd3FBZQV4lzWrEuH6Vefy/qGL+YXH7uHHU4foCcJllUMwy8nsT7mYy7tX8pUrb+HirkGSuIpP63l6NiVNG8SNKS7pXsWfbnvbnLPtrAjTaczre9bw5v4h1MVzcv5OPSYo8j9e+AEfeeobWBFWhCVCyWqLhGwxKBTLOcUevjGyi0/sehAbFHCuwaU9q7mmd2jO4RBZTUK2HvFXl7yTC7r6qTcmSZMaqYvxaUzSmOaCcj9fuOzdDBW6qHu3rI6YWTYA8Pla/h9tvZ7eoEia1mfX9rNmHJbAhgQmIG7M8Kb+9bxtcCNTzaNiyHjDB4cuwc7bJubUY8MSd+x7nN967gFWFbowCLFmNQUKTCQNJtIGKtk5wn1BkTuHn2UynkHEIMbyL4e24TliWZqgvW3tNs6rrMAndYpRhSAqEdgIEQjFksQ11pX7+I/nvoGZYyxGvaYBYEWYTGPePrCJa/qGcGmdQOwRVh9GHEoaPFMdx5ggj8fhDX1DOPUEYph2MZdWVvKe1eej6ZEGER7F2pBnpg/xG89+h74gQlVxebOpqTQG4G2Dm3j74CYS70nUUzCWvfUpnpwewdgIl9S5aeUWLu9exVQazzaFsiK8tW89qp4ZVX7nuQe49ZG/4btjexGbfVZgLD6p8d7VF3BJZUUGgmViBZYFAIQsdLpx5eY5sbtXj9iQT+99jDf+8LNc/+DnePePv8zuxjQYS8VGkIdaNZfy7zZeRSUoZq+bTeaAiuF3nv9HRpM6kdhZ4U+mDV7fu5ZvXP2z3HXFe/nKVbfysQuupeEc1mQlZ3sa0yAGp55yEPHrm64mzruTebI+BX1BBCbkv73wQ/7Ts/dzz+EXuO3xr/LczBjY7AArVU93VOaGwU3UlpEVWBYAcOopm5DLugYhP3jBq2JsyJ7qBP/+2X9gOKmiwN2HdvLLz3wbEcN3xnZTMJaRpM6Ng5u4de1FuKQ+G/p5VWxQ4IHRl7jr0POzeXwrQtWlbOsa5IuXv4fLulcSpw3UJ7yl/xwiY/GacYJifgKZFcElDd6z5iJuWXU+h+IaRbHUXMKeeArxjq+PvEhfoYtVhQrDjRm+fHAnYo+4I1XP1T1rMre2TPIC5sxrfyaogrX0hYVMZWcbgBpeqk+ReE+3jfCqrIi6eHLmMB/bcT/fGtlNKNnrPrH1OqLcO0vLmyvKH+56EKdHOnlKfuzMb2y+hoGoiziuZbUCYrlj/xNUfYIAPUGByyoDkBM3A1if8omt13FuuZeJtEElKHD7nkc5VJ/MqgZUSTQ7vzBp6WcsefXAxmKFol0+28qWhwuQLFuWNONUzc94Vsd55V56ggJJSwvYmTTm93f9CEFouJQ/u+htXFBZiWth/l4VExS459Bz3Du6iz4bzW7nbnjHUKHCG/uGUNcgEIM1Afuq4/z53u102ZCXG1O8Z9UWNnUN4l2anUcogveOtYVu7rjkn1C22Uniz0yP8L7tdzGRxoQmO1wyEsN1A+fMgqf5vSKxyz4KWNJMRbNSZ8YlPF+fRI2Zrcv3LmVNqY8PDG3jcDyDAGFe3FEwAaNJnU9sfQs3rb6QNDmS9NE8h193Cb//4o+wYlA5ArZUHSujMiuDApJ3+FI8/VGJGwc3Yb3jXSu38DtbfhJcOudgSCOCSxtc3beWL19xCxuK3Uy4mAcnDzDlEgIxvFyf5P1rt/HGvnPwaTwbaSAwmtaJz0A/42PJNjhaGSWR5lk8S0gCE/V8Z+wl3rnq/JabMfi0wUfPfROH0wZ37H2CRm5WyybgDy68jn+z4SpcUp2zT8+rx0ZlvvDSdn4w/jIrotKRDJwu7IZUlbJY7rj4HTxdG+eicl+W919AWFYMLqlzTe8a7rv6Nj655yH+Zngn+xtToIYPnXMFf7D1OtQnLa/NOos/MTOShZ858V1KKysiyfwVsqMygapaX+o0sEep2JC7h5/jNzZdzUBezZOdba+UVPnU1hv4wNqLeXjyAILwk/1DvK6yCpfU56R7swoey0Rjho/vfpDyvKIQBQKxjMQ1RtI666IulPzgR/UY4OKuAdQ7FH9MTbU5OFcGIf/1grfwqxuu4qnqGINBgQsrK8Cnc1rXSw6m+0Z35+cLLe3I0/v141mA5j3NtCjGkiWBSibghdoEf7T7YX73wutJG9MYY3MIKKQxV/eu5er+oezWXIpfYHOmU08QdnH7C/fz9PQIq6LynAoeJSsf2x9P89jUYdau6sUljqDlbbxLcy5x/CnIklQeH1fpCwq8qW8I1OPTGBFmSadTjw0KPDTxMveN7qXHRouyhf0EXLtVtroQB8iO34IJ771TVdFssBRXqo6+oMD/3P0I9xx4hqBQIfVu9u5FBJ/GpHGNNK7iF4ilnXqCoMij43uzsu2gQKLuqM8S9XhVPrP/idmDn+YKVk7JfdkmENIY9elsZrIJuCaJ+C/PfY+6S/NDJ5dmXnMZivfeARO5jOcAoFk17QGTpukoUGWJzz/RfJ5CMXzwyb/nW4eeIyhWcChOfd6hQwhyEtgqJAVS77A24lBS40NP3kvsXWZqF7C1qSq9tsBdB3dy5/6nCAoVEu9elU9uriUcETx51CHYqMRHn72fe0d20ReckRVBAaq5bE0uawW0ed6Ryd2BLRQK1lr7c8aY7qV2Bc2ij8Q77jywg4oJuaZ/PcaEiKakLYUVmnMHnydpTFRmT32Sn9t+N49OHaQnKJxg1U2wxvD3Iy9yadcgF/StQ7wjVZ9vO1da9xSczNV85ew9hQWqwEef/jaf3P0w/WHxjKwEioio6qhz7s/iOK428TkfAAYI4ziOy+XyrSKyGpb+JKQmCED46sGd/HB8P6sLXawr9hJFpayCx1jEBhgbYmzEpE/5/MtP8a+f+BpPz4zSGxSyZMyJ1iDIkjV3HthB7BMu6F5Jb1TB5O8tNkCan9e8pOVn2/pzMPs6YyOqPuXewy/y4Se/zt8MP0t/WDxTyR/NAbBrfHz8z5sGs2kFZJ4F6AIag4ODnzbG3KqqLvcZZyRDaMUwntaxGK7oWcVP9a9nW2Ula6IyCAzHVZ6YOsS3RnazfeogJRtSNKfWC6AZjk0kDTaVe7lhYCOX96xmVVSmZC1FCbLcgxEEM+dgKK+ZtifeUfeOqnccTqo8PT3CA2N72T51CBE504UgTkSs9/7OkZGRDwKFnAymgA9aLNisO1XVx4Bbz2SGKrsRT29QQIEfTx3kBxP7MRiCfIt2ohk/KNmQ/rA463dPNQQVYDAqcTCu8pd7t2fuIc/8WWSW0YvMLTHRPLzyee4hq1/MQFGyAT1BlHOOM7+PIJdpCkSttz8/DHSATZLkUWOMWw6p4qbP7LIh3TaaFVpTe5u/u1dZ/5+qpyCWUlSeZe/aQlCPWWLeBIUcaWB9Ou7pdGZ7VdUlSfJobs1d65eZDwAPFOI4fjKKot3GmHNV1S8HIDTN7XztPd0JqVP30zlQdH46ZVkMLyLGe787juMnc/OfLJQH0BYLYBqNxrCqfl9EdLl9o844ZQKoqvr9RqMxnMvbtbp9s4AL8ICo6t2qKpyFu4deQ8PkCb27YbaE0h3PAgDEQLFer3/Pe/+kZMlw35nLthteRMR7/2S9Xv8eUMxly7EsALmgPSC1Wm3Me//Z5ejYOuOkuS3e+8/WarWxFgvg54bB86Ka/B8aQKlarX5BVV8QEdOxAm2n/UZVX6hWq18ASrlM/Txrf0wAOEAajcZwmqa355ygYwXaRfUzWUmaprfn5E9a+N0cAMgCCbhmVjDKkaMDAwN3GmOuPZOZwc44+dRJnvm7f3R09NZcprXc/6ctIGAhDtBqBdLmlSTJR1V1NHcFHUuwvMM+o6qjSZJ8tFWGC2k/J6nNpTiO9xeLxZeNMTdzZDeWdOZ72ZG+ZuLnVyYmJu7LmX99Ic0/EQCk5dEDlXq9/mihUPDGmGs7IFi2wrfOud8dGxv7X0CFrK4jnZ/8OVUL0AqCfygWi4Ex5idb3rADgjPM+AFyv/+HY2Njv0e2qltdwPzzSgDQBIEC5Vqt9q1CodAwxlyXJ4mWxaLRa5nwiYg45357bGzs93Ph18hy/sf0/acKAFrIYVe9Xv+HKIqeMca8XkR6cxDQsQZLqvVeRCywP03Tj4yPj/9Vi9mPW0y/Px5xP1kXQMubNEHwRBAE94rIWmPM1hZrQAcMi+bnZ319Tvb+NkmSD09MTHy/xezHufYfV/NPRUjSAhab5wgCoNwUeG9v703W2o8YYy7LExE0k0kd93BatD3fQJXXGni/3Tn3yYmJia+2yKbV57sWZXzVAGj9PzMPBIU8YVQDenp6et4RBMFtInKNiEQtYGg1Q/OjB+lo9lFa3pwX0xS6qsaq+sM0TT83OTn5d8AkWaIuJkvzpvPM/gmF/0omvym8JggMEObxpsmBUO7u7r7UGHNjEARvBC4RkdJR31qPqqB4rSWYWkPtBXcgqWoNeDxN0+97778+NTX1WK7ppVzI9RZzf9xw73QBoBUE5hgWweQ3lQC9xWJxY6lUugi4RFUvtNauAvqB7tyNhMebhLNS5eeCP8mFOgWMOecOisgO4PFarfZ0vV7fTbahI8wvfwyN96cq/FdjfmXeZeddzZslv8lmA/6oUCh0ee+7rbXdxpiKqhaNMQUgMMa8JhDgvc/2snjfEJG6937aOTdljJlqNBozHFm3DzlSttdUKjfvmr89gaUAwEJAMC1gMPMew3lkcD5iW93A2Q4CnWf+51vU1jlKWjS89VGPMX8sNQCO8mUtX8Qs8OVaLYYcgxCezSDQlu84n/jpPI2erySeuQUdp4U7ne6JlmOgu/U5swBoFvu+liPjX+h5nRcx6TGspJ5OgS0Jyz1G6NcBwLG1WZciSlrqiZbXiKBfLTCWLCT+/yXtyp4nWJlAAAAAAElFTkSuQmCC";

// node_modules/marked/lib/marked.esm.js
function X() {
  return { async: false, breaks: false, extensions: null, gfm: true, hooks: null, pedantic: false, renderer: null, silent: false, tokenizer: null, walkTokens: null };
}
__name(X, "X");
var $ = X();
function Oe(l3) {
  $ = l3;
}
__name(Oe, "Oe");
var W = { exec: /* @__PURE__ */ __name(() => null, "exec") };
function Q(l3) {
  let e = [];
  return (t) => {
    let n2 = Math.max(0, Math.min(3, t - 1)), r = e[n2];
    return r || (r = l3(n2), e[n2] = r), r;
  };
}
__name(Q, "Q");
function h(l3, e = "") {
  let t = typeof l3 == "string" ? l3 : l3.source, n2 = { replace: /* @__PURE__ */ __name((r, s2) => {
    let i = typeof s2 == "string" ? s2 : s2.source;
    return i = i.replace(x.caret, "$1"), t = t.replace(r, i), n2;
  }, "replace"), getRegex: /* @__PURE__ */ __name(() => new RegExp(t, e), "getRegex") };
  return n2;
}
__name(h, "h");
var Te = ((l3 = "") => {
  try {
    return !!new RegExp("(?<=1)(?<!1)" + l3);
  } catch {
    return false;
  }
})();
var Ge = "^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)";
var x = { codeRemoveIndent: /^(?: {0,3}\t| {1,4})/gm, listInterruptsParagraph: /^ {0,3}(?:[*+-]|0{0,8}1[.)])[ \t]+[^ \t\n]/, outputLinkReplace: /\\([\[\]])/g, indentCodeCompensation: /^( {1,3})(?:`{3}|~{3})/, beginningSpace: /^[ \t]{1,3}/, endingHash: /#$/, startingSpaceChar: /^ /, endingSpaceChar: / $/, endingSpaceTabChar: /[ \t]$/, nonSpaceChar: /[^ ]/, newLineCharGlobal: /\n/g, tabCharGlobal: /\t/g, leadingSpaceTab: /^[ \t]+/, multipleSpaceGlobal: /\s+/g, multipleSpaceTabGlobal: /[ \t\r\n]+/g, blankLine: /^[ \t]*$/, doubleBlankLine: /\n[ \t]*\n[ \t]*$/, textIndentedContinuation: /^(?:\n(?: {4}| {0,3}\t)[ \t]*[^ \t\n][^\n]*)+/, blockquoteStart: /^ {0,3}>/, blockquoteSetextReplace: /\n {0,3}((?:=+|-+)[ \t]*)(?=\n|$)/g, blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm, blockquoteMarkerWhitespace: /^( {0,3}>)(\t[ \t]*)/gm, blockquoteFenceOpen: /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/, blockquoteFenceClose: /^ {0,3}(`{3,}|~{3,})[ \t]*$/, blockquoteListItemStart: /^ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|$)/, nestedBlockMarker: /^ {0,3}(?:(?:[*+-]|\d{1,9}[.)])(?: |$)|> ?)/, listSetextUnderline: /^ {0,3}(?:=+|-+)[ \t]*$/, listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g, listIsTask: /^\[[ xX]\][ \t]+\S/, listReplaceTask: /^\[[ xX]\][ \t]+/, listTaskCheckbox: /\[[ xX]\]/, anyLine: /\n.*\n/, hrefBrackets: /^<(.*)>$/, tableHeader: new RegExp(Ge + "(?:\\n|$)"), tableDelimiter: /[:|]/, tableContent: /[^ \t\r\n]/, tableAlignChars: /^\||\| *$/g, tableRowBlankLine: /\n[ \t]*$/, tableAlignRight: /^ *-+: *$/, tableAlignCenter: /^ *:-+: *$/, tableAlignLeft: /^ *:-+ *$/, startATag: /^<a /i, endATag: /^<\/a>/i, startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i, endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i, startAngleBracket: /^</, endAngleBracket: />$/, pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/, unicodeAlphaNumeric: /[\p{L}\p{N}]/u, numericCharacterReference: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/, numericCharacterReferenceOrAmpersand: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, escapeTest: /[&<>"']/, escapeReplace: /[&<>"']/g, escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/, escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, caret: /(^|[^\[])\^/g, percentDecode: /%25/g, findPipe: /\|/g, splitPipe: / \|/, slashPipe: /\\\|/g, carriageReturn: /\r\n|\r/g, spaceLine: /^ +$/gm, notSpaceStart: /^\S*/, endingNewline: /\n$/, listItemRegex: /* @__PURE__ */ __name((l3) => new RegExp(`^( {0,3}${l3})((?:[	 ][^\\n]*)?(?:\\n|$))`), "listItemRegex"), nextBulletRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)), hrRegex: Q((l3) => new RegExp(`^ {0,${l3}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)), fencesBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:\`{3,}(?=[^\`\\n]*(?:\\n|$))|~~~)`)), headingBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}#{1,6}(?:[ \\t\\n]|$)`)), pedanticHeadingBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}#`)), htmlBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:</?(?:${ye})(?:[ \\t]+|\\n|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`, "i")), blockquoteBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}>`)), nestedContainerMarkers: /^(?: {0,3}(?:(?:[*+-]|\d{1,9}[.)])[ \t]+|>[ \t]?))+/, listTextInterrupt: /^(?:[><]|#{1,6}(?:[ \t]|$)|```|~~~|(?:[*+-]|\d{1,9}[.)])(?:[ \t]|$)|(?:=+|-+)[ \t]*$|(?:[-*_][ \t]*){3,}$)|\|/ };
var ct = /^(?:[ \t]*(?:\n|$))+/;
var ht = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
var dt = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}(?:(?=`)\1`*|(?=~)\1~*)[ \t]*(?=\n|$)|$)/;
var ie = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
var gt = /^ {0,3}(#{1,6})(?=[ \t\n]|$)(.*)(?:\n+|$)/;
var oe = / {0,3}#{1,6}(?:[ \t\n]|$)/;
var Pe = / {0,3}(?:[*+-]|\d{1,9}[.)])/;
var ye = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
var ae = h(" {0,3}(?:</?(?:tag)(?:[ \\t]+|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", ye).getRegex();
var Qe = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?![ \t]*\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+)[ \t]*(?:\n+|$)/;
var We = /* @__PURE__ */ __name((l3) => h(Qe).replace(/bull/g, Pe).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}(?=[^`\n]*(?:\n|$))|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, l3).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/\|table/g, "").replace(/html/g, ae).getRegex(), "We");
var ve = We(oe);
var je = h(Qe).replace(/bull/g, Pe).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}(?=[^`\n]*(?:\n|$))|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, oe).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).replace(/html/g, ae).getRegex();
var Se = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/;
var kt = /^[^\n]+/;
var _e = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\\n]|\n(?![ \t]*\n))+/;
var ft = h(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<(?:\\.|[^\n<>\\])*>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", _e).replace("title", /(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\\n]|\n(?!\n))*'|\((?:\\[\s\S]|[^()\\])*\))/).getRegex();
var xt = h(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g, Pe).getRegex();
var Ce = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
var mt = h("^ {0,3}(?:<(script|pre|style|textarea)(?:[\\s>]|$)[\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?:[ \\t]+|\\n|/?>|$)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*?[ \\t]*/?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))", "i").replace("comment", Ce).replace("tag", ye).replace("attribute", /[ \t]+[a-zA-Z:_][\w.:-]*(?:[ \t]*=[ \t]*"[^"\n]*"|[ \t]*=[ \t]*'[^'\n]*'|[ \t]*=[ \t]*[^\s"'=<>`]+)?/).getRegex();
var $e = /* @__PURE__ */ __name((l3, e = oe) => h(Se).replace("hr", ie).replace("heading", e).replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", l3).replace("html", ae).getRegex(), "$e");
var bt = $e(x.listInterruptsParagraph);
var Ue = / {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/;
var Rt = $e(Ue);
var Ze = / {0,3}> ?(?:(?!blank)(paragraph)|[^\n]*)(?:\n|$)/;
var Ke = /* @__PURE__ */ __name((l3) => h(/^(first)(?:next)*/).replace("first", h(Ze).replace("blank", /[ \t]*(?:\n|$)| {4}/).getRegex()).replace("next", h(Ze).replace("blank", /[ \t]*(?:\n|$)/).getRegex()).replace(/paragraph/g, l3).getRegex(), "Ke");
var Ot = Ke(Rt);
var Ie = { blockquote: Ot, code: ht, def: ft, fences: dt, heading: gt, hr: ie, html: mt, lheading: ve, lheadingAfterDef: h(ve).replace("(?: {4}| {0,3}\\t)|", "").getRegex(), list: xt, newline: ct, paragraph: bt, table: W, text: kt };
var Tt = h(Ge + "(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", ie).replace("heading", oe).replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|0{0,8}1[.)])[ \\t]").replace("html", ae).getRegex();
var wt = { ...Ie, lheading: je, lheadingAfterDef: h(je).replace("(?: {4}| {0,3}\\t)|", "").getRegex(), table: Tt, paragraph: h(Se).replace("hr", ie).replace("heading", oe).replace("|lheading", "").replace("table", x.tableHeader).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", x.listInterruptsParagraph).replace("html", ae).getRegex() };
var Xe = / {0,3}#{1,6}(?:\s|$)/;
var Pt = We(Xe);
var yt = { ...Ie, blockquote: Ke($e(Ue, Xe)), html: h(`^ *(?:comment(?: *\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1>(?: *\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?>(?: *\\n{2,}|\\s*$))`).replace("comment", Ce).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(), def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/, heading: /^(#{1,6})(.*)(?:\n+|$)/, fences: W, lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/, paragraph: h(Se).replace("hr", ie).replace("heading", ` *#{1,6} *[^
]`).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").replace("lheading", Pt).getRegex() };
var St = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
var _t = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
var Ve = /^( {2,}|\\)\n(?!\s*$)[ \t]*/;
var Ct = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
var M = /[\p{P}\p{S}]/u;
var V = /[\s\p{P}\p{S}]/u;
var J = /[^\s\p{P}\p{S}]/u;
var $t = h(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, V).getRegex();
var It = /[\p{Pi}\p{Ps}"']/u;
var Je = /(?!~)[\p{P}\p{S}]/u;
var Lt = /(?!~)[\s\p{P}\p{S}]/u;
var At = /(?:[^\s\p{P}\p{S}]|~)/u;
var Et = h(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", Te ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
var Ye = /^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/;
var zt = h(Ye, "u").replace(/punct/g, M).getRegex();
var Mt = h(Ye, "u").replace(/punct/g, Je).getRegex();
var Bt = /^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/;
var Dt = h(Bt, "u").replace(/openQuote/g, It).replace(/punct/g, M).getRegex();
var et = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
var qt = h(et, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
var Ht = h(et, "gu").replace(/\(\?=\[\\s\]\|\$\)/g, "(?=~*(?:[\\s]|$))").replace(/\(\?=punctSpace\|\$\)/g, "(?=~*(?:punctSpace|$))").replace(/\(\?=notPunctSpace\)/g, `(?=~*${J.source})`).replace(/\(\?=punct\)/g, "(?=~*punct)").replace(/notPunctSpace/g, At).replace(/punctSpace/g, Lt).replace(/punct/g, Je).getRegex();
var vt = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)";
var jt = h(vt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
var Zt = h("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
var Nt = "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)";
var Ft = h(Nt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
var Gt = h(/^~~?(?:((?!~)punct)|[^\s~])/, "u").replace(/punct/g, M).getRegex();
var Qt = "^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)";
var Wt = h(Qt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
var Ut = h(/\\(punct)/, "gu").replace(/punct/g, M).getRegex();
var Kt = h(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/, "gu").replace(/punct/g, M).getRegex();
var Xt = h(/^<(scheme:[^ \x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
var Vt = h(Ce).replace("(?:-->|$)", "-->").getRegex();
var Jt = h("^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", Vt).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
var tt = /\[(?:\\[\s\S]|[^\[\]\\])*\]/;
var de = h(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace("brackets", tt).getRegex();
var ge = /\\[^ \t\n\x00-\x1f]|\\(?=[ \t\n])|[^ \t\n\x00-\x1f\\()]/;
var Yt = h(/\((?:char)*\)/).replace("char", ge).getRegex();
var en = h(/\((?:char|p1)*\)/).replace("char", ge).replace("p1", Yt).getRegex();
var tn = h(/\((?:char|p2)*\)/).replace("char", ge).replace("p2", en).getRegex();
var nn = h(/(?!<)(?:char|p3)+/).replace("char", ge).replace("p3", tn).getRegex();
var rn = h(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace("label", de).replace("href", h(/<(?:\\.|[^\n<>\\])*>|bareHref|(?=\))/).replace("bareHref", nn).getRegex()).replace("title", /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\((?:\\[\s\S]|[^()\\])*\)/).getRegex();
var sn = h(/^!?\[(label)\]\[(ref)\]/).replace("label", de).replace("ref", _e).getRegex();
var on = h(/^!?\[(ref)\](?:\[\])?/).replace("ref", _e).getRegex();
var Ne = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/;
var an = h(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace("brackets", tt).getRegex();
var ln = h("reflink|nolink(?!\\()", "g").replace("reflink", h(/^!?\[(label)\]\[(ref)\]/).replace("label", an).replace("ref", Ne).getRegex()).replace("nolink", h(/^!?\[(ref)\](?:\[\])?/).replace("ref", Ne).getRegex()).getRegex();
var Fe = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
var un = /[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/;
var pn = h(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g, un).getRegex();
var Le = { _backpedal: W, anyPunctuation: Ut, anyPunctuationOutsideCode: Kt, autolink: Xt, blockSkip: Et, br: Ve, code: _t, del: W, delLDelim: W, delRDelim: W, emStrongLDelim: zt, emStrongRDelimAst: qt, emStrongRDelimUnd: Zt, escape: St, link: rn, nolink: on, punctuation: $t, reflink: sn, reflinkSearch: ln, tag: Jt, text: Ct, url: W };
var cn = { ...Le, emStrongLDelim: Dt, emStrongRDelimAst: jt, emStrongRDelimUnd: Ft, link: h(/^!?\[(label)\]\((.*?)\)/).replace("label", de).getRegex(), reflink: h(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", de).getRegex() };
var we = { ...Le, emStrongRDelimAst: Ht, emStrongLDelim: Mt, delLDelim: Gt, delRDelim: Wt, url: h(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("emailProtocol", pn).replace("protocol", Fe).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(), _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/, del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/, text: h(/^(?:[A-Za-z0-9.+-]+(?=@)|[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocolStart(?:protocol):\/\/|wwwStart|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace("protocolStart", Te ? "(?<![a-zA-Z])" : "").replace("protocol", Fe).replace(/emailProtocol/g, /(?:mailto|xmpp):/).replace("wwwStart", Te ? "(?<![^\\s*_~(])www\\." : "www\\.").getRegex() };
var hn = { ...we, br: h(Ve).replace("{2,}", "*").getRegex(), text: h(we.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex() };
var le = { normal: Ie, gfm: wt, pedantic: yt };
var Y = { normal: Le, gfm: we, breaks: hn, pedantic: cn };
var dn = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var nt = /* @__PURE__ */ __name((l3) => dn[l3], "nt");
function P(l3, e) {
  if (e) {
    if (x.escapeTest.test(l3)) return l3.replace(x.escapeReplace, nt);
  } else if (x.escapeTestNoEncode.test(l3)) return l3.replace(x.escapeReplaceNoEncode, nt);
  return l3;
}
__name(P, "P");
function st(l3) {
  return x.numericCharacterReference.test(l3) ? l3.replace(x.numericCharacterReferenceOrAmpersand, (e, t, n2) => {
    if (t === void 0 && n2 === void 0) return "&amp;";
    let r = t === void 0 ? Number.parseInt(n2, 16) : Number.parseInt(t, 10);
    return r === 0 || r > 1114111 || r >= 55296 && r <= 57343 ? "\uFFFD" : r === 38 ? "&amp;" : String.fromCodePoint(r);
  }) : l3;
}
__name(st, "st");
function Ae(l3) {
  try {
    l3 = encodeURI(l3).replace(x.percentDecode, "%");
  } catch {
    return null;
  }
  return l3;
}
__name(Ae, "Ae");
function ke(l3, e) {
  let t = l3.replace(x.findPipe, (s2, i, o) => {
    let a = false, p = i;
    for (; --p >= 0 && o[p] === "\\"; ) a = !a;
    return a ? "|" : " |";
  }), n2 = t.split(x.splitPipe), r = 0;
  if (x.tableContent.test(n2[0]) || n2.shift(), n2.length > 0 && !x.tableContent.test(n2[n2.length - 1]) && n2.pop(), e) if (n2.length > e) n2.splice(e);
  else for (; n2.length < e; ) n2.push("");
  for (; r < n2.length; r++) {
    let s2 = n2[r], i = s2.search(x.tableContent);
    if (i === -1) {
      n2[r] = "";
      continue;
    }
    let o = s2.length;
    for (; !x.tableContent.test(s2[o - 1]); ) o--;
    n2[r] = s2.slice(i, o).replace(x.slashPipe, "|");
  }
  return n2;
}
__name(ke, "ke");
function B(l3, e, t) {
  let n2 = l3.length;
  if (n2 === 0) return "";
  let r = 0;
  for (; r < n2; ) {
    let s2 = l3.charAt(n2 - r - 1);
    if (s2 === e && !t) r++;
    else if (s2 !== e && t) r++;
    else break;
  }
  return l3.slice(0, n2 - r);
}
__name(B, "B");
function Ee(l3) {
  let e = l3.split(`
`), t = e.length - 1;
  for (; t >= 0 && x.blankLine.test(e[t]); ) t--;
  return e.length - t <= 2 ? l3 : e.slice(0, t + 1).join(`
`);
}
__name(Ee, "Ee");
function te(l3, e = false) {
  let t = e ? x.multipleSpaceGlobal : x.multipleSpaceTabGlobal;
  return l3.trim().replace(t, " ").toLowerCase().toUpperCase().toLowerCase();
}
__name(te, "te");
function ze(l3, e) {
  if (l3.indexOf(e[0]) === -1 && l3.indexOf(e[1]) === -1) return -1;
  let t = 0;
  for (let n2 = 0; n2 < l3.length; n2++) if (l3[n2] === "\\") n2++;
  else if (l3[n2] === e[0]) t++;
  else if (l3[n2] === e[1] && (t--, t < 0)) return n2;
  return t > 0 ? -2 : -1;
}
__name(ze, "ze");
var ee = /* @__PURE__ */ new WeakMap();
function Me(l3) {
  let e = { "*": -1, _: -1 }, t = -1, n2 = l3.length;
  for (let r = 0; r < n2; r++) {
    let s2 = l3[r];
    if (s2 !== "*" && s2 !== "_" && s2 !== "~") continue;
    let i = r === 0 ? `
` : l3[r - 1], o = r + 1;
    for (; o < n2 && l3[o] === s2; ) o++;
    i !== " " && i !== "	" && i !== `
` && i !== "\r" && i !== "\f" && (s2 === "~" ? t = r : e[s2] = r), r = o - 1;
  }
  return { maskedSrc: l3, lastPossibleEmStrongCloserIndex: e, lastPossibleDelCloserIndex: t };
}
__name(Me, "Me");
function it(l3, e) {
  let t = Me(e), n2 = ee.get(l3);
  n2 ? n2.push(t) : ee.set(l3, [t]);
}
__name(it, "it");
function ot(l3) {
  let e = ee.get(l3);
  e && (e.pop(), e.length === 0 && ee.delete(l3));
}
__name(ot, "ot");
function fe(l3, e, t) {
  let n2 = ee.get(l3)?.at(-1);
  return n2 && n2.maskedSrc === e ? n2.lastPossibleEmStrongCloserIndex[t] : Me(e).lastPossibleEmStrongCloserIndex[t];
}
__name(fe, "fe");
function xe(l3, e) {
  let t = ee.get(l3)?.at(-1);
  return t && t.maskedSrc === e ? t.lastPossibleDelCloserIndex : Me(e).lastPossibleDelCloserIndex;
}
__name(xe, "xe");
function ne(l3, e = 0) {
  let t = e, n2 = "";
  for (let r of l3) if (r === "	") {
    let s2 = 4 - t % 4;
    n2 += " ".repeat(s2), t += s2;
  } else n2 += r, t++;
  return n2;
}
__name(ne, "ne");
function at(l3) {
  let e, t = false;
  return l3.map((n2) => {
    if (t) return n2;
    let { depth: r, expanded: s2, keptIndent: i, content: o } = gn(n2, e?.depth ?? 1 / 0);
    if (e?.depth !== r && (e = void 0), e) {
      let p = x.blockquoteFenceClose.exec(o)?.[1];
      return !p || p[0] !== e.marker[0] || p.length < e.marker.length ? i : (e = void 0, s2);
    }
    if (t = x.blockquoteListItemStart.test(o), t) return n2;
    let a = x.blockquoteFenceOpen.exec(o)?.[1];
    return a && (e = { marker: a, depth: r }), s2;
  }).join(`
`);
}
__name(at, "at");
function gn(l3, e) {
  let t = 0, n2 = 0, r = 0, s2 = 0, i = "";
  for (; r < e; ) {
    let u = t, d = n2;
    for (; l3[u] === " " || l3[u] === "	"; ) d += rt(l3[u], d), u++;
    if (l3[u] !== ">" || d - s2 > 3) break;
    i += " ".repeat(d - n2) + ">", r++, t = u + 1, n2 = d + 1, s2 = l3[t] === " " || l3[t] === "	" ? n2 + 1 : n2;
  }
  if (r === 0) return { depth: r, expanded: l3, keptIndent: l3, content: l3 };
  let o = "", a = "";
  for (; (l3[t] === " " || l3[t] === "	") && n2 < s2 + 4; ) {
    let u = rt(l3[t], n2);
    o += " ".repeat(u), a += n2 < s2 && u > 1 ? " ".repeat(u) : l3[t], n2 += u, t++;
  }
  let p = l3.slice(t);
  return { depth: r, expanded: i + o + p, keptIndent: i + a + p, content: " ".repeat(Math.max(0, n2 - s2)) + p };
}
__name(gn, "gn");
function rt(l3, e) {
  return l3 === "	" ? 4 - e % 4 : 1;
}
__name(rt, "rt");
function kn(l3, e) {
  let t = "";
  for (let n2 = 0; n2 < l3.length; n2++) {
    if (l3[n2] === "`") {
      let r = e.inline.code.exec(l3.slice(n2));
      if (r) {
        t += r[0], n2 += r[0].length - 1;
        continue;
      }
    }
    if (l3[n2] === "\\" && (l3[n2 + 1] === "[" || l3[n2 + 1] === "]")) {
      t += l3[n2 + 1], n2++;
      continue;
    }
    t += l3[n2];
  }
  return t;
}
__name(kn, "kn");
function lt(l3, e, t, n2, r) {
  let s2 = e.href, i = e.title || null, o = kn(l3[1], r), a = l3[0].charAt(0) === "!", p = n2.state.inLink, u = n2.state.linkEmitted, d = n2.state.inRawBlock;
  n2.state.inLink = true, n2.state.linkEmitted = false;
  let k = n2.inlineTokens(o), g = n2.state.linkEmitted;
  if (n2.state.linkEmitted = u, n2.state.inLink = p, !a) {
    if (g) {
      n2.state.inRawBlock = d;
      return;
    }
    n2.state.linkEmitted = true;
  }
  return { type: a ? "image" : "link", raw: t, href: s2, title: i, text: o, tokens: k };
}
__name(lt, "lt");
function fn(l3, e, t, n2) {
  let r = l3.match(t.other.indentCodeCompensation);
  if (r === null) return e;
  let s2 = r[1].length;
  return e.split(`
`).map((i) => {
    let o = i.match(t.other.beginningSpace);
    if (o === null) return i;
    let [a] = o, p = a.indexOf("	");
    if (p !== -1 && p < s2) {
      if (n2) return " ".repeat(4 - s2) + i.slice(p + 1);
      if (l3[s2] === "~") return i;
    }
    return i.slice(Math.min(a.length, s2));
  }).join(`
`);
}
__name(fn, "fn");
function ut(l3, e, t) {
  let n2 = l3, r;
  for (; !e.test(n2) && (r = t.other.nestedBlockMarker.exec(n2)); ) n2 = n2.slice(r[0].length);
  return n2;
}
__name(ut, "ut");
function pt(l3, e, t, n2) {
  if (!e.includes("<")) return false;
  for (let r = 0; r < e.length; r++) {
    if (e[r] === "\\") {
      r++;
      continue;
    }
    if (e[r] === "`") {
      let o = n2.inline.code.exec(e.slice(r));
      if (o) {
        r += o[0].length - 1;
        continue;
      }
    }
    if (e[r] !== "<") continue;
    let s2 = l3.slice(t + r), i = n2.inline.tag.exec(s2) || n2.inline.autolink.exec(s2);
    if (i) {
      if (i[0].length > e.length - r) return true;
      r += i[0].length - 1;
    }
  }
  return false;
}
__name(pt, "pt");
var I = class {
  static {
    __name(this, "I");
  }
  options;
  rules;
  lexer;
  constructor(e) {
    this.options = e || $;
  }
  space(e) {
    let t = this.rules.block.newline.exec(e);
    if (t && t[0].length > 0) return { type: "space", raw: t[0] };
  }
  code(e) {
    if (!this.options.pedantic && this.lexer?.state.lastToken?.type === "def") return;
    let t = this.rules.block.code.exec(e);
    if (t) {
      let n2 = this.options.pedantic ? t[0] : Ee(t[0]), r = n2.replace(this.rules.other.codeRemoveIndent, "");
      return { type: "code", raw: n2, codeBlockStyle: "indented", text: r };
    }
  }
  fences(e) {
    let t = this.rules.block.fences.exec(e);
    if (t) {
      let n2 = t[0], r = fn(n2, t[3] || "", this.rules, this.lexer.state.top && !this.lexer.state.inBlockquote);
      t[3] !== void 0 && (r === "" || r.endsWith(`
`)) && (r += `
`);
      let s2 = t[2];
      if (s2) {
        let i = 0, o = s2.length;
        for (; i < o && (s2[i] === " " || s2[i] === "	"); ) i++;
        for (; o > i && (s2[o - 1] === " " || s2[o - 1] === "	"); ) o--;
        s2 = s2.slice(i, o).replace(this.rules.inline.anyPunctuation, "$1");
      }
      return { type: "code", raw: n2, lang: s2, text: r };
    }
  }
  heading(e) {
    let t = this.rules.block.heading.exec(e);
    if (t) {
      let n2 = t[2].trim();
      if (this.rules.other.endingHash.test(n2)) {
        let r = B(n2, "#");
        (this.options.pedantic || !r || this.rules.other.endingSpaceTabChar.test(r)) && (n2 = r.trim());
      }
      return { type: "heading", raw: B(t[0], `
`), depth: t[1].length, text: n2, tokens: this.lexer.inline(n2) };
    }
  }
  hr(e) {
    let t = this.rules.block.hr.exec(e);
    if (t) return { type: "hr", raw: B(t[0], `
`) };
  }
  blockquote(e) {
    let t = this.rules.block.blockquote.exec(e);
    if (t) {
      let n2 = B(t[0], `
`).split(`
`), r = "", s2 = "", i = [];
      for (; n2.length > 0; ) {
        let o = false, a = [], p;
        for (p = 0; p < n2.length; p++) if (this.rules.other.blockquoteStart.test(n2[p])) a.push(n2[p]), o = true;
        else if (!o) a.push(n2[p]);
        else break;
        n2 = n2.slice(p);
        let u = a.join(`
`), k = (this.lexer.state.top && !this.lexer.state.inBlockquote && u.includes("	") ? at(a) : u).replace(this.rules.other.blockquoteMarkerWhitespace, (R, _, b) => b.startsWith(" ") ? _ + " " + b.slice(1) : _ + ne(b, _.length)).replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
        r = r ? `${r}
${u}` : u, s2 = s2 ? `${s2}
${k}` : k;
        let g = this.lexer.state.top, c = this.lexer.state.inBlockquote, O = this.lexer.state.lastToken;
        if (this.lexer.state.top = true, this.lexer.state.inBlockquote = true, this.lexer.blockTokens(k, i, true), this.lexer.state.top = g, this.lexer.state.inBlockquote = c, n2.length === 0) break;
        let m = i.length - 1;
        for (; !this.options.pedantic && m >= 0 && i[m].type === "space"; ) m--;
        let w = i[m], f = i.slice(m + 1).map((R) => R.raw).join("");
        if (w?.type === "code" || w?.type === "heading" || w?.type === "hr" || w?.type === "html" || w?.type === "table") break;
        if (w?.type === "blockquote") {
          let R = w, _ = n2.join(`
`), b = R.raw + f + `
` + _.replace(this.rules.other.blockquoteSetextReplace2, "");
          this.lexer.state.inBlockquote = true, this.lexer.state.lastToken = i[m - 1];
          let L = this.blockquote(b);
          this.lexer.state.inBlockquote = c, this.lexer.state.lastToken = O, i.splice(m, i.length - m, L);
          let A = b.substring(L.raw.length).replace(/^\n/, ""), E = A ? A.split(`
`).length : 0, Z = E ? n2.slice(0, -E) : n2;
          if (Z.length > 0 && (r = `${r}
${Z.join(`
`)}`), s2 = s2.substring(0, s2.length - f.length - R.text.length) + L.text, n2 = n2.slice(Z.length), n2.length > 0 && this.rules.other.blockquoteStart.test(n2[0])) continue;
          break;
        } else if (w?.type === "list") {
          let R = w, _ = R.raw + f + `
` + n2.join(`
`);
          this.lexer.state.inBlockquote = true, this.lexer.state.lastToken = i[m - 1];
          let b = this.list(_);
          this.lexer.state.top = g, this.lexer.state.inBlockquote = c, this.lexer.state.lastToken = O, i.splice(m, i.length - m, b);
          let L = R.raw.length + f.length, A = b.raw.length > L ? _.slice(L + 1, b.raw.length).split(`
`).length : 0;
          if (A > 0) {
            let E = n2.slice(0, A).join(`
`);
            r = `${r}
${E}`, s2 = `${s2}
${E}`;
          }
          if (n2 = n2.slice(A), n2.length > 0 && !this.rules.other.blockquoteStart.test(n2[0])) break;
          continue;
        }
      }
      return { type: "blockquote", raw: r, tokens: i, text: s2 };
    }
  }
  list(e) {
    let t = this.rules.block.list.exec(e);
    if (t) {
      if (!this.options.pedantic && this.lexer.state.lastToken?.type === "text" && !this.rules.other.listInterruptsParagraph.test(e)) return;
      let n2 = e, r = /* @__PURE__ */ __name(() => n2.length - e.length, "r"), s2 = t[1].trim(), i = s2.length > 1, o = { type: "list", raw: "", ordered: i, start: i ? +s2.slice(0, -1) : "", loose: false, items: [] };
      s2 = i ? `\\d{1,9}\\${s2.slice(-1)}` : `\\${s2}`, this.options.pedantic && (s2 = i ? s2 : "[*+-]");
      let a = this.rules.other.listItemRegex(s2), p = false;
      for (; e; ) {
        let g = false, c = "";
        if (!(t = a.exec(e)) || this.rules.block.hr.test(e)) break;
        let O = r();
        e = e.substring(t[0].length);
        let m = t[2].split(`
`, 1)[0], w = t[1].length, f = this.options.pedantic ? ne(m, w) : m.replace(this.rules.other.leadingSpaceTab, (A) => ne(A, w)), R = e.split(`
`, 1)[0], _ = !f.trim(), b = 0;
        if (this.options.pedantic ? (b = 2, c = f.trimStart()) : _ ? b = w + 1 : (b = f.search(this.rules.other.nonSpaceChar), b = b > 4 ? 1 : b, c = f.slice(b), f = c, b += w), _ && this.rules.other.blankLine.test(R) && (e = e.substring(R.length + 1), g = true), !g) {
          let A = this.rules.other.nextBulletRegex(b), E = this.rules.other.hrRegex(b), Z = this.rules.other.fencesBeginRegex(b), G = this.options.pedantic ? this.rules.other.pedanticHeadingBeginRegex(b) : this.rules.other.headingBeginRegex(b), re = this.rules.other.htmlBeginRegex(b), pe = this.rules.other.blockquoteBeginRegex(b), ce = false, N = this.options.pedantic ? -2 : -1, De = 0, he = 0;
          for (; e; ) {
            let qe = e.split(`
`, 1)[0], q;
            if (R = qe, this.options.pedantic ? (R = R.replace(this.rules.other.listReplaceNesting, "  "), q = R) : q = R.replace(this.rules.other.leadingSpaceTab, (H) => ne(H)), Z.test(R) || G.test(R) || re.test(R) || pe.test(R) || A.test(R) || E.test(R)) break;
            if (q.search(this.rules.other.nonSpaceChar) >= b || !R.trim()) c += `
` + q.slice(b), ce = false;
            else {
              if (_) break;
              if (N > -2 && he <= c.length) {
                for (let C of c.slice(he).split(`
`)) {
                  let K = C.search(this.rules.other.nonSpaceChar);
                  if (N >= 0 && K >= 0 && (K >= N + 4 || !this.rules.other.listTextInterrupt.test(C.slice(K)))) continue;
                  N = -1;
                  let v = C.includes("	") ? C : ut(C, E, this.rules), se = v.search(this.rules.other.nonSpaceChar);
                  if (se < 0 || se > 3) continue;
                  let Re = v.slice(se);
                  if (!this.rules.other.listTextInterrupt.test(Re)) N = C.length - Re.length, De = v === C ? N + 4 : 0;
                  else if ("`~<".includes(Re[0])) {
                    N = -2;
                    break;
                  }
                }
                he = c.length + 1;
              }
              let H = f;
              if (!this.options.pedantic && !c.includes(`
`) && !f.includes("	") && (H = ut(f, E, this.rules), !H.trim())) break;
              let me = H.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4;
              if (me && N < 0 || Z.test(H) || G.test(H) || re.test(H) || E.test(H)) break;
              if (!this.options.pedantic && !ce) {
                let C = f.replace(this.rules.other.nestedContainerMarkers, "");
                if (this.rules.block.fences.test(C) || this.rules.block.heading.test(C) || this.rules.block.hr.test(C)) break;
              }
              let He = !this.options.pedantic && this.rules.other.listSetextUnderline.test(R) && (me || !R.includes("	") && this.rules.block.lheading.test(`${f}
${R}`)) ? " ".repeat(me ? De : 4) + R.trimStart() : R, be = !this.options.pedantic && !ce && q.startsWith("    ") ? this.rules.block.list.exec(f) : null;
              if (be?.[2]) {
                let C = be[1].length, K = be[2].replace(this.rules.other.leadingSpaceTab, (se) => ne(se, C)), v = K.search(this.rules.other.nonSpaceChar);
                v > 0 && v <= 4 && !this.rules.other.nestedBlockMarker.test(K.slice(v)) && q.search(this.rules.other.nonSpaceChar) >= C + v && this.rules.other.listInterruptsParagraph.test(q.slice(C + v)) && (He = `    ${q}`);
              }
              c += `
` + He, he = c.length + 1, ce = true;
            }
            _ = !R.trim(), e = e.substring(qe.length + 1), f = q.slice(b);
          }
        }
        let L = n2.slice(O, r());
        o.loose || (p ? o.loose = true : this.rules.other.doubleBlankLine.test(L) && (p = true)), o.items.push({ type: "list_item", raw: L, task: !!this.options.gfm && this.rules.other.listIsTask.test(c), loose: false, text: c, tokens: [] });
      }
      let u = o.items.at(-1);
      if (u) u.raw = u.raw.trimEnd(), u.text = u.text.trimEnd();
      else return;
      o.raw = n2.slice(0, r()).trimEnd();
      let d = [], k = this.lexer.state.top;
      for (let g of o.items) if (this.lexer.state.top = false, d.push(this.lexer.inlineQueue.length), g.tokens = this.lexer.blockTokens(g.text, []), !o.loose) {
        let c = g.tokens.filter((m) => m.type === "space"), O = c.length > 0 && c.some((m) => this.rules.other.anyLine.test(m.raw));
        o.loose = O;
      }
      this.lexer.state.top = k;
      for (let g = 0; g < o.items.length; g++) {
        let c = o.items[g], O = c.tokens[0];
        if (c.task && (O?.type === "text" || O?.type === "paragraph")) {
          c.text = c.text.replace(this.rules.other.listReplaceTask, ""), O.raw = O.raw.replace(this.rules.other.listReplaceTask, ""), O.text = O.text.replace(this.rules.other.listReplaceTask, "");
          let m = this.lexer.inlineQueue;
          for (let f = d[g]; f < m.length; f++) if (m[f].tokens === O.tokens) {
            m[f].src = m[f].src.replace(this.rules.other.listReplaceTask, "");
            break;
          }
          let w = this.rules.other.listTaskCheckbox.exec(c.raw);
          if (w) {
            let f = { type: "checkbox", raw: w[0] + " ", checked: w[0] !== "[ ]" };
            c.checked = f.checked, o.loose ? c.tokens[0] && ["paragraph", "text"].includes(c.tokens[0].type) && "tokens" in c.tokens[0] && c.tokens[0].tokens ? (c.tokens[0].raw = f.raw + c.tokens[0].raw, c.tokens[0].text = f.raw + c.tokens[0].text, c.tokens[0].tokens.unshift(f)) : c.tokens.unshift({ type: "paragraph", raw: f.raw, text: f.raw, tokens: [f] }) : c.tokens.unshift(f);
          }
        } else c.task && (c.task = false);
      }
      if (o.loose) for (let g of o.items) {
        g.loose = true;
        for (let c of g.tokens) c.type === "text" && (c.type = "paragraph");
      }
      return o;
    }
  }
  html(e) {
    let t = this.rules.block.html.exec(e);
    if (t) {
      let n2 = this.lexer.state.lastToken?.type;
      if (!this.options.pedantic && (n2 === "paragraph" || n2 === "text") && !this.rules.other.htmlBeginRegex(4).test(e)) return;
      let r = Ee(t[0]);
      return { type: "html", block: true, raw: r, pre: t[1] === "pre" || t[1] === "script" || t[1] === "style", text: r };
    }
  }
  def(e) {
    let t = this.rules.block.def.exec(e);
    if (t) {
      if (!this.rules.other.startAngleBracket.test(t[2]) && ze(t[2], "()") !== -1) return;
      let n2 = te(t[1], this.options.pedantic), r = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", s2 = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
      return { type: "def", tag: n2, raw: B(t[0], `
`), href: r, title: s2 };
    }
  }
  table(e) {
    let t, n2;
    if (this.options.gfm && !this.options.pedantic) {
      let o = this.rules.other.tableHeader.exec(e);
      if (!o || !this.rules.other.tableDelimiter.test(o[2]) || (t = ke(o[1]), n2 = o[2].replace(this.rules.other.tableAlignChars, "").split("|"), t.length !== n2.length)) return;
    }
    let r = this.rules.block.table.exec(e);
    if (!r || !this.rules.other.tableDelimiter.test(r[2])) return;
    t ??= ke(r[1]), n2 ??= r[2].replace(this.rules.other.tableAlignChars, "").split("|");
    let s2 = this.rules.other.tableContent.test(r[3] ?? "") ? r[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], i = { type: "table", raw: B(r[0], `
`), header: [], align: [], rows: [] };
    if (t.length === n2.length) {
      for (let o of n2) this.rules.other.tableAlignRight.test(o) ? i.align.push("right") : this.rules.other.tableAlignCenter.test(o) ? i.align.push("center") : this.rules.other.tableAlignLeft.test(o) ? i.align.push("left") : i.align.push(null);
      for (let o = 0; o < t.length; o++) i.header.push({ text: t[o], tokens: this.lexer.inline(t[o]), header: true, align: i.align[o] });
      for (let o of s2) i.rows.push(ke(o, i.header.length).map((a, p) => ({ text: a, tokens: this.lexer.inline(a), header: false, align: i.align[p] })));
      return i;
    }
  }
  lheading(e) {
    let n2 = (!this.options.pedantic && this.lexer?.state.lastToken?.type === "def" ? this.rules.block.lheadingAfterDef : this.rules.block.lheading).exec(e);
    if (n2) {
      let r = n2[1].trim();
      return { type: "heading", raw: B(n2[0], `
`), depth: n2[2].charAt(0) === "=" ? 1 : 2, text: r, tokens: this.lexer.inline(r) };
    }
  }
  paragraph(e) {
    let t = this.rules.block.paragraph.exec(e);
    if (t) {
      let n2 = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
      return { type: "paragraph", raw: t[0], text: n2, tokens: this.lexer.inline(n2) };
    }
  }
  text(e) {
    let t = this.rules.block.text.exec(e);
    if (t) {
      let n2 = t[0], r = t[0], s2 = this.rules.other.textIndentedContinuation.exec(e.slice(n2.length));
      return s2 && (n2 += s2[0], r += s2[0].replace(this.rules.other.codeRemoveIndent, "")), { type: "text", raw: n2, text: r, tokens: this.lexer.inline(r) };
    }
  }
  escape(e) {
    if (e.charCodeAt(0) !== 92) return;
    let t = this.rules.inline.escape.exec(e);
    if (t) return { type: "escape", raw: t[0], text: t[1] };
  }
  tag(e) {
    if (e.charCodeAt(0) !== 60) return;
    let t = this.rules.inline.tag.exec(e);
    if (t) return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = true : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = false), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = true : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = false), { type: "html", raw: t[0], inLink: this.lexer.state.inLink, inRawBlock: this.lexer.state.inRawBlock, block: false, text: t[0] };
  }
  link(e) {
    if (this.lexer.state.linkParenPossible === false) return;
    let t = e.charCodeAt(0);
    if (t !== 91 && t !== 33) return;
    let n2 = this.rules.inline.link.exec(e);
    if (n2) {
      let r = n2[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && pt(e, n2[1], r, this.rules)) return;
      let s2 = n2[2].trim();
      if (!this.options.pedantic && this.rules.other.startAngleBracket.test(s2)) {
        if (!this.rules.other.endAngleBracket.test(s2)) return;
        let p = B(s2.slice(0, -1), "\\");
        if ((s2.length - p.length) % 2 === 0) return;
      } else {
        let p = ze(n2[2], "()");
        if (p === -2) return;
        if (p > -1) {
          let d = (n2[0].indexOf("!") === 0 ? 5 : 4) + n2[1].length + p;
          n2[2] = n2[2].substring(0, p), n2[0] = n2[0].substring(0, d).trim(), n2[3] = "";
        }
      }
      let i = B(n2[0].slice(0, -1), "\\");
      if ((n2[0].length - i.length) % 2 === 0) return;
      let o = n2[2], a = "";
      if (this.options.pedantic) {
        let p = this.rules.other.pedanticHrefTitle.exec(o);
        p && (o = p[1], a = p[3]);
      } else a = n2[3] ? n2[3].slice(1, -1) : "";
      return this.options.pedantic && (o = o.trim()), this.rules.other.startAngleBracket.test(o) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(s2) ? o = o.slice(1) : o = o.slice(1, -1)), lt(n2, { href: o && o.replace(this.rules.inline.anyPunctuation, "$1"), title: a && a.replace(this.rules.inline.anyPunctuation, "$1") }, n2[0], this.lexer, this.rules);
    }
  }
  reflink(e, t) {
    let n2 = e.charCodeAt(0);
    if (n2 !== 91 && n2 !== 33) return;
    let r;
    if ((r = this.rules.inline.reflink.exec(e)) || (r = this.rules.inline.nolink.exec(e))) {
      let s2 = r[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && pt(e, r[1], s2, this.rules)) return;
      let i = t[te(r[2] || r[1], this.options.pedantic)];
      if (!i) {
        let o = r[0].charAt(0);
        return { type: "text", raw: o, text: o };
      }
      return lt(r, i, r[0], this.lexer, this.rules);
    }
  }
  emStrong(e, t, n2 = "") {
    let r = this.rules.inline.emStrongLDelim.exec(e);
    if (!r || !r[1] && !r[2] && !r[3] && !r[4]) return;
    let s2 = r[0][0], i = n2 === s2, o = t.length - e.length, a = o;
    for (; !this.options.pedantic && a > 0 && t[a - 1] === s2; ) a--;
    let p = [...t.slice(Math.max(0, a - 2), a)].at(-1) ?? "", u = p === "*" || p === "_" || !!this.rules.inline.punctuation.exec(p);
    a < o && (n2 = p);
    let d = a < o ? u : n2 === "*" || n2 === "_" || !!this.rules.inline.punctuation.exec(n2);
    if (r[4] && n2.match(this.rules.other.unicodeAlphaNumeric)) return;
    let k = r[1] || r[3] || "";
    if (!k || !n2 || d) {
      let g = [...r[0]].length - 1, c, O, m = g, w = 0, f = o - a + g, R = !this.options.pedantic && !!p.trim() && (!!k || s2 === "*" && !u);
      if (s2 !== "*" && s2 !== "_") return;
      let _ = s2 === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd, b = fe(this, t, s2), L = t.length - e.length + g;
      if (b < L) return;
      t = t.slice(-1 * e.length + g);
      let A = b - L;
      for (_.lastIndex = 0; (r = _.exec(t)) !== null && !(r.index > A); ) {
        if (c = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !c) continue;
        O = [...c].length;
        let E = O > m - g;
        if (r[3] || r[4]) {
          m += O;
          continue;
        } else if ((r[5] || r[6] || R && E) && f % 3 && !((f + O) % 3)) {
          if (i && (r[5] || r[6])) break;
          w += O;
          continue;
        }
        if (m -= O, m > 0) continue;
        O = Math.min(O, O + m + w);
        let Z = [...r[0]][0].length, G = e.slice(0, g + r.index + Z + O);
        if (Math.min(g, O) % 2) {
          let pe = G.slice(1, -1);
          return { type: "em", raw: G, text: pe, tokens: this.lexer.inlineTokens(pe) };
        }
        let re = G.slice(2, -2);
        return { type: "strong", raw: G, text: re, tokens: this.lexer.inlineTokens(re) };
      }
    }
  }
  codespan(e) {
    if (e.charCodeAt(0) !== 96) return;
    let t = this.rules.inline.code.exec(e);
    if (t) {
      let n2 = t[2].replace(this.rules.other.newLineCharGlobal, " "), r = this.rules.other.nonSpaceChar.test(n2), s2 = this.rules.other.startingSpaceChar.test(n2) && this.rules.other.endingSpaceChar.test(n2);
      return r && s2 && (n2 = n2.substring(1, n2.length - 1)), { type: "codespan", raw: t[0], text: n2 };
    }
  }
  br(e) {
    let t = e.charCodeAt(0);
    if (t !== 32 && t !== 92 && t !== 10) return;
    let n2 = this.rules.inline.br.exec(e);
    if (n2) return { type: "br", raw: n2[0] };
  }
  del(e, t, n2 = "") {
    if (e.charCodeAt(0) !== 126) return;
    let r = this.rules.inline.delLDelim.exec(e);
    if (!r) return;
    if (!(r[1] || "") || !n2 || this.rules.inline.punctuation.exec(n2)) {
      let i = [...r[0]].length - 1, o, a, p = i, u = this.rules.inline.delRDelim, d = xe(this, t), k = t.length - e.length + i;
      if (d < k) return;
      t = t.slice(-1 * e.length + i);
      let g = d - k;
      for (u.lastIndex = 0; (r = u.exec(t)) !== null && !(r.index > g); ) {
        if (o = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !o || (a = [...o].length, a !== i)) continue;
        if (r[3] || r[4]) {
          p += a;
          continue;
        }
        if (p -= a, p > 0) continue;
        a = Math.min(a, a + p);
        let c = [...r[0]][0].length, O = e.slice(0, i + r.index + c + a), m = O.slice(i, -i);
        return { type: "del", raw: O, text: m, tokens: this.lexer.inlineTokens(m) };
      }
    }
  }
  autolink(e) {
    if (e.charCodeAt(0) !== 60) return;
    let t = this.rules.inline.autolink.exec(e);
    if (t) {
      let n2, r;
      return t[2] === "@" ? (n2 = t[1], r = "mailto:" + n2) : (n2 = t[1], r = n2), { type: "link", raw: t[0], text: n2, href: r, autolink: true, tokens: [{ type: "text", raw: n2, text: n2 }] };
    }
  }
  url(e) {
    let t;
    if (t = this.rules.inline.url.exec(e)) {
      let n2, r;
      if (t[2] === "@") n2 = t[0], r = "mailto:" + n2;
      else {
        let s2;
        do
          s2 = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
        while (s2 !== t[0]);
        n2 = t[0], t[1] === "www." ? r = "http://" + t[0] : r = t[0];
      }
      return { type: "link", raw: t[0], text: n2, href: r, autolink: true, tokens: [{ type: "text", raw: n2, text: n2 }] };
    }
  }
  inlineText(e) {
    let t = this.rules.inline.text.exec(e);
    if (t) {
      let n2 = this.lexer.state.inRawBlock;
      return { type: "text", raw: t[0], text: n2 ? t[0] : st(t[0]), escaped: n2 };
    }
  }
};
var y = class l {
  static {
    __name(this, "l");
  }
  tokens;
  options;
  state;
  inlineQueue;
  tokenizer;
  constructor(e) {
    this.tokens = [], this.tokens.links = /* @__PURE__ */ Object.create(null), this.options = e || $, this.options.tokenizer = this.options.tokenizer || new I(), this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = { inLink: false, inRawBlock: false, linkEmitted: false, linkParenPossible: true, top: true, inBlockquote: false };
    let t = { other: x, block: le.normal, inline: Y.normal };
    this.options.pedantic ? (t.block = le.pedantic, t.inline = Y.pedantic) : this.options.gfm && (t.block = le.gfm, this.options.breaks ? t.inline = Y.breaks : t.inline = Y.gfm), this.tokenizer.rules = t;
  }
  static get rules() {
    return { block: le, inline: Y };
  }
  static lex(e, t) {
    return new l(t).lex(e);
  }
  static lexInline(e, t) {
    let n2 = new l(t);
    return e.includes("\r") && (e = e.replace(x.carriageReturn, `
`)), n2.inlineTokens(e);
  }
  lex(e) {
    e = e.replace(x.carriageReturn, `
`), this.blockTokens(e, this.tokens);
    for (let t = 0; t < this.inlineQueue.length; t++) {
      let n2 = this.inlineQueue[t];
      this.state.inRawBlock = false, this.inlineTokens(n2.src, n2.tokens);
    }
    return this.inlineQueue = [], this.tokens;
  }
  blockTokens(e, t = [], n2 = false) {
    this.tokenizer.lexer = this;
    let r = this.state.lastToken;
    this.options.pedantic && (e = e.replace(x.tabCharGlobal, "    ").replace(x.spaceLine, ""));
    let s2 = 1 / 0, i, o = this.options.gfm && !this.options.pedantic && this.tokenizer.paragraph === I.prototype.paragraph;
    for (; e; ) {
      if (e.length < s2) s2 = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      this.state.lastToken = t.at(-1);
      let a;
      if (this.options.extensions?.block?.some((u) => (a = u.call({ lexer: this }, e, t)) ? (e = e.substring(a.raw.length), t.push(a), true) : false)) continue;
      if (a = this.tokenizer.space(e)) {
        e = e.substring(a.raw.length);
        let u = t.at(-1);
        a.raw.length === 1 && u !== void 0 ? u.raw += `
` : t.push(a);
        continue;
      }
      if (a = this.tokenizer.code(e)) {
        e = e.substring(a.raw.length);
        let u = t.at(-1);
        u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.at(-1).src = u.text) : t.push(a);
        continue;
      }
      if (a = this.tokenizer.fences(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.heading(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.hr(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.blockquote(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.list(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.html(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.def(e)) {
        e = e.substring(a.raw.length);
        let u = t.at(-1);
        u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.raw, this.inlineQueue.at(-1).src = u.text) : (this.tokens.links[a.tag] || (this.tokens.links[a.tag] = { href: a.href, title: a.title }), t.push(a));
        continue;
      }
      if (a = this.tokenizer.table(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      if (a = this.tokenizer.lheading(e)) {
        e = e.substring(a.raw.length), t.push(a);
        continue;
      }
      let p = e;
      if (this.options.extensions?.startBlock) {
        let u = 1 / 0, d = e.slice(1), k;
        this.options.extensions.startBlock.forEach((g) => {
          k = g.call({ lexer: this }, d), typeof k == "number" && k >= 0 && (u = Math.min(u, k));
        }), u < 1 / 0 && u >= 0 && (p = e.substring(0, u + 1));
      }
      if (this.state.top && (a = this.tokenizer.paragraph(p))) {
        let u = t.at(-1);
        (n2 || u === i && o) && u?.type === "paragraph" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text, i = u) : (t.push(a), i = a), n2 = p.length !== e.length, e = e.substring(a.raw.length);
        continue;
      }
      if (a = this.tokenizer.text(e)) {
        e = e.substring(a.raw.length);
        let u = t.at(-1);
        u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text) : t.push(a);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return this.state.top = true, this.state.lastToken = r, t;
  }
  inline(e, t = []) {
    return this.inlineQueue.push({ src: e, tokens: t }), t;
  }
  linkInText(e) {
    if (!e.includes("[")) return false;
    let t = this.tokenizer.rules.inline.link;
    for (let n2 of e.matchAll(this.tokenizer.rules.inline.blockSkip)) if (t.test(n2[0]) && e.charAt(n2.index - 1) !== "!") return true;
    for (let n2 of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)) {
      let r = n2[0], s2 = r.lastIndexOf("[");
      if (!(r.charAt(0) === "!" || !Object.hasOwn(this.tokens.links, te(r.slice(s2 + 1, -1), this.options.pedantic))) && !(s2 > 1 && this.linkInText(r.slice(1, s2 - 1)))) return true;
    }
    return false;
  }
  inlineTokens(e, t = []) {
    this.tokenizer.lexer = this;
    let n2 = this.state.linkParenPossible;
    this.state.linkParenPossible = e.includes(")");
    try {
      return this.#t(e, t);
    } finally {
      this.state.linkParenPossible = n2;
    }
  }
  #t(e, t) {
    let n2 = e.includes("*") || e.includes("_") || e.includes("~"), r = n2 || this.options.hooks?.emStrongMask || this.tokenizer.emStrong !== I.prototype.emStrong || this.tokenizer.del !== I.prototype.del ? this.#r(e) : e;
    if (!n2) return this.#e(e, r, t);
    it(this.tokenizer, r);
    try {
      return this.#e(e, r, t);
    } finally {
      ot(this.tokenizer);
    }
  }
  #e(e, t, n2) {
    let r = false, s2 = "", i = 1 / 0;
    for (; e; ) {
      if (e.length < i) i = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      r || (s2 = ""), r = false;
      let o;
      if (this.options.extensions?.inline?.some((u) => (o = u.call({ lexer: this }, e, n2)) ? (e = e.substring(o.raw.length), n2.push(o), true) : false)) continue;
      if (o = this.tokenizer.escape(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.tag(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.link(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.reflink(e, this.tokens.links)) {
        e = e.substring(o.raw.length);
        let u = n2.at(-1);
        o.type === "text" && u?.type === "text" ? (u.raw += o.raw, u.text += o.text) : n2.push(o);
        continue;
      }
      let a = e[0];
      if (a === "*" || a === "_") {
        let u = t.length - e.length;
        if (fe(this.tokenizer, t, a) <= u) {
          let k = 1;
          for (; k < e.length && e.charCodeAt(k) === a.charCodeAt(0); ) k++;
          let g = e.substring(0, k), c = n2.at(-1);
          c?.type === "text" && !!c.escaped === this.state.inRawBlock ? (c.raw += g, c.text += g) : n2.push({ type: "text", raw: g, text: g, escaped: this.state.inRawBlock }), e = e.substring(k), s2 = a, r = true;
          continue;
        }
      } else if (a === "~") {
        let u = t.length - e.length;
        if (xe(this.tokenizer, t) <= u) {
          let k = 1;
          for (; k < e.length && e.charCodeAt(k) === 126; ) k++;
          let g = e.substring(0, k), c = n2.at(-1);
          c?.type === "text" && !!c.escaped === this.state.inRawBlock ? (c.raw += g, c.text += g) : n2.push({ type: "text", raw: g, text: g, escaped: this.state.inRawBlock }), e = e.substring(k), s2 = a, r = true;
          continue;
        }
      }
      if (o = this.tokenizer.emStrong(e, t, s2)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.codespan(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.br(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.del(e, t, s2)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (o = this.tokenizer.autolink(e)) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      if (!this.state.inLink && (o = this.tokenizer.url(e))) {
        e = e.substring(o.raw.length), n2.push(o);
        continue;
      }
      let p = e;
      if (this.options.extensions?.startInline) {
        let u = 1 / 0, d = e.slice(1), k;
        this.options.extensions.startInline.forEach((g) => {
          k = g.call({ lexer: this }, d), typeof k == "number" && k >= 0 && (u = Math.min(u, k));
        }), u < 1 / 0 && u >= 0 && (p = e.substring(0, u + 1));
      }
      if (o = this.tokenizer.inlineText(p)) {
        e = e.substring(o.raw.length), o.raw.slice(-1) !== "_" && (s2 = o.raw.slice(-1)), r = true;
        let u = n2.at(-1);
        u?.type === "text" ? (u.raw += o.raw, u.text += o.text) : n2.push(o);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return n2;
  }
  #n(e, t) {
    let { blockSkip: n2, tag: r, autolink: s2 } = this.tokenizer.rules.inline, i = "", o = 0, a;
    for (n2.lastIndex = 0; a = n2.exec(e); ) {
      let p = a.index + (a[2] ? a[2].length : 0), u = a.index + a[0].length;
      if (e.charAt(p) === "<") {
        let d = t.slice(p), k = r.exec(d) || s2.exec(d);
        if (!k) {
          n2.lastIndex = p + 1;
          continue;
        }
        u = p + k[0].length, n2.lastIndex = u;
      }
      i += e.slice(o, p) + "[" + "a".repeat(u - p - 2) + "]", o = u;
    }
    return i + e.slice(o);
  }
  #r(e) {
    let t = e;
    if (this.tokens.links && e.includes("[")) {
      let n2 = this.tokenizer.rules.inline.reflinkSearch, r = /* @__PURE__ */ __name((s2) => {
        let i = s2.lastIndexOf("[");
        if (!Object.hasOwn(this.tokens.links, te(s2.slice(i + 1, -1), this.options.pedantic))) return s2;
        if (i > 1 && s2.charAt(0) !== "!") {
          let o = s2.slice(1, i - 1);
          if (this.linkInText(o)) return "[" + o.replace(n2, r) + "][" + "a".repeat(s2.length - i - 2) + "]";
        }
        return "[" + "a".repeat(s2.length - 2) + "]";
      }, "r");
      t = t.replace(n2, r);
    }
    return t = t.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode, (n2, r, s2) => s2 ? "+".repeat(n2.length) : r ? r + n2.slice(r.length, -r.length).replace(/`/g, "+") + r : n2), t = this.#n(t, e), t = this.options.hooks?.emStrongMask?.call({ lexer: this }, t) ?? t, t;
  }
  infiniteLoopError(e) {
    let t = "Infinite loop on byte: " + e;
    if (this.options.silent) console.error(t);
    else throw new Error(t);
  }
};
function Be(l3, e = false) {
  let t;
  for (let n2 = 0; n2 < l3.length; n2++) {
    let r = l3[n2], s2 = r;
    if (r.type === "codespan" || r.type === "escape" || e && r.type === "text") {
      let i = P(r.text, true);
      i !== r.text && (s2 = { ...r, text: i });
    } else if (r.type === "link" && r.autolink) {
      let i = P(r.text, true), o = r.tokens, a = o && (o.length === 1 && o[0].type === "text" && o[0].text === r.text ? i !== r.text ? [{ ...o[0], text: i }] : o : Be(o, true));
      (i !== r.text || a !== o) && (s2 = a !== o ? { ...r, text: i, tokens: a } : { ...r, text: i });
    } else if ("tokens" in r && r.tokens) {
      let i = Be(r.tokens, e);
      i !== r.tokens && (s2 = { ...r, tokens: i });
    }
    s2 !== r ? (t || (t = l3.slice(0, n2)), t.push(s2)) : t && t.push(r);
  }
  return t || l3;
}
__name(Be, "Be");
var D = class {
  static {
    __name(this, "D");
  }
  options;
  parser;
  constructor(e) {
    this.options = e || $;
  }
  space(e) {
    return "";
  }
  code({ text: e, lang: t, escaped: n2 }) {
    let r = (t || "").trim().match(x.notSpaceStart)?.[0], s2 = e ? e.replace(x.endingNewline, "") + `
` : "";
    return r ? '<pre><code class="language-' + P(r) + '">' + (n2 ? s2 : P(s2, true)) + `</code></pre>
` : "<pre><code>" + (n2 ? s2 : P(s2, true)) + `</code></pre>
`;
  }
  blockquote({ tokens: e }) {
    return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
  }
  html({ text: e }) {
    return e;
  }
  def(e) {
    return "";
  }
  heading({ tokens: e, depth: t }) {
    return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
  }
  hr(e) {
    return `<hr>
`;
  }
  list(e) {
    let t = e.ordered, n2 = e.start, r = "";
    for (let o = 0; o < e.items.length; o++) {
      let a = e.items[o];
      r += this.listitem(a);
    }
    let s2 = t ? "ol" : "ul", i = t && n2 !== 1 ? ' start="' + n2 + '"' : "";
    return "<" + s2 + i + `>
` + r + "</" + s2 + `>
`;
  }
  listitem(e) {
    return `<li>${this.parser.parse(e.tokens)}</li>
`;
  }
  checkbox({ checked: e }) {
    return "<input " + (e ? 'checked="" ' : "") + 'disabled="" type="checkbox"> ';
  }
  paragraph({ tokens: e }) {
    return `<p>${this.parser.parseInline(e)}</p>
`;
  }
  table(e) {
    let t = "", n2 = "";
    for (let s2 = 0; s2 < e.header.length; s2++) n2 += this.tablecell(e.header[s2]);
    t += this.tablerow({ text: n2 });
    let r = "";
    for (let s2 = 0; s2 < e.rows.length; s2++) {
      let i = e.rows[s2];
      n2 = "";
      for (let o = 0; o < i.length; o++) n2 += this.tablecell(i[o]);
      r += this.tablerow({ text: n2 });
    }
    return r && (r = `<tbody>${r}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + r + `</table>
`;
  }
  tablerow({ text: e }) {
    return `<tr>
${e}</tr>
`;
  }
  tablecell(e) {
    let t = this.parser.parseInline(e.tokens), n2 = e.header ? "th" : "td";
    return (e.align ? `<${n2} align="${e.align}">` : `<${n2}>`) + t + `</${n2}>
`;
  }
  strong({ tokens: e }) {
    return `<strong>${this.parser.parseInline(e)}</strong>`;
  }
  em({ tokens: e }) {
    return `<em>${this.parser.parseInline(e)}</em>`;
  }
  codespan({ text: e }) {
    return `<code>${P(e, true)}</code>`;
  }
  br(e) {
    return "<br>";
  }
  del({ tokens: e }) {
    return `<del>${this.parser.parseInline(e)}</del>`;
  }
  link({ href: e, title: t, text: n2, tokens: r, autolink: s2 }) {
    let i = s2 ? P(n2, true) : this.parser.parseInline(r), o = Ae(e);
    if (o === null) return i;
    e = P(o, s2);
    let a = '<a href="' + e + '"';
    return t && (a += ' title="' + P(t) + '"'), a += ">" + i + "</a>", a;
  }
  image({ href: e, title: t, text: n2, tokens: r }) {
    r && (n2 = this.parser.parseInline(Be(r), this.parser.textRenderer));
    let s2 = Ae(e);
    if (s2 === null) return P(n2);
    e = s2;
    let i = `<img src="${P(e)}" alt="${P(n2)}"`;
    return t && (i += ` title="${P(t)}"`), i += ">", i;
  }
  text(e) {
    return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : "escaped" in e && e.escaped ? e.text : P(e.text);
  }
};
var j = class {
  static {
    __name(this, "j");
  }
  parser;
  strong({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  em({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  codespan({ text: e }) {
    return e;
  }
  del({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  html({ text: e }) {
    return e;
  }
  text({ text: e }) {
    return e;
  }
  link({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  image({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  br() {
    return `
`;
  }
  checkbox({ raw: e }) {
    return e;
  }
};
var S = class l2 {
  static {
    __name(this, "l");
  }
  options;
  renderer;
  textRenderer;
  constructor(e) {
    this.options = e || $, this.options.renderer = this.options.renderer || new D(), this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new j(), this.textRenderer.parser = this;
  }
  static parse(e, t) {
    return new l2(t).parse(e);
  }
  static parseInline(e, t) {
    return new l2(t).parseInline(e);
  }
  parse(e) {
    this.renderer.parser = this;
    let t = "";
    for (let n2 = 0; n2 < e.length; n2++) {
      let r = e[n2], s2 = this.options.extensions?.renderers;
      if (s2 && Object.hasOwn(s2, r.type) && s2[r.type]) {
        let o = r, a = s2[o.type].call({ parser: this }, o);
        if (a !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "checkbox", "html", "def", "paragraph", "text"].includes(o.type)) {
          t += a === false ? "" : a ?? "";
          continue;
        }
      }
      let i = r;
      switch (i.type) {
        case "space": {
          t += this.renderer.space(i);
          break;
        }
        case "hr": {
          t += this.renderer.hr(i);
          break;
        }
        case "heading": {
          t += this.renderer.heading(i);
          break;
        }
        case "code": {
          t += this.renderer.code(i);
          break;
        }
        case "table": {
          t += this.renderer.table(i);
          break;
        }
        case "blockquote": {
          t += this.renderer.blockquote(i);
          break;
        }
        case "list": {
          t += this.renderer.list(i);
          break;
        }
        case "checkbox": {
          t += this.renderer.checkbox(i);
          break;
        }
        case "html": {
          t += this.renderer.html(i);
          break;
        }
        case "def": {
          t += this.renderer.def(i);
          break;
        }
        case "paragraph": {
          t += this.renderer.paragraph(i);
          break;
        }
        case "text": {
          t += this.renderer.text(i);
          break;
        }
        default: {
          let o = 'Token with "' + i.type + '" type was not found.';
          if (this.options.silent) return console.error(o), "";
          throw new Error(o);
        }
      }
    }
    return t;
  }
  parseInline(e, t = this.renderer) {
    t.parser = this;
    let n2 = "";
    for (let r = 0; r < e.length; r++) {
      let s2 = e[r], i = this.options.extensions?.renderers;
      if (i && Object.hasOwn(i, s2.type) && i[s2.type]) {
        let a = i[s2.type].call({ parser: this }, s2);
        if (a !== false || !["escape", "html", "link", "image", "checkbox", "strong", "em", "codespan", "br", "del", "text"].includes(s2.type)) {
          n2 += a === false ? "" : a ?? "";
          continue;
        }
      }
      let o = s2;
      switch (o.type) {
        case "escape": {
          n2 += t.text(o);
          break;
        }
        case "html": {
          n2 += t.html(o);
          break;
        }
        case "link": {
          n2 += t.link(o);
          break;
        }
        case "image": {
          n2 += t.image(o);
          break;
        }
        case "checkbox": {
          n2 += t.checkbox(o);
          break;
        }
        case "strong": {
          n2 += t.strong(o);
          break;
        }
        case "em": {
          n2 += t.em(o);
          break;
        }
        case "codespan": {
          n2 += t.codespan(o);
          break;
        }
        case "br": {
          n2 += t.br(o);
          break;
        }
        case "del": {
          n2 += t.del(o);
          break;
        }
        case "text": {
          n2 += t.text(o);
          break;
        }
        default: {
          let a = 'Token with "' + o.type + '" type was not found.';
          if (this.options.silent) return console.error(a), "";
          throw new Error(a);
        }
      }
    }
    return n2;
  }
};
var z = class {
  static {
    __name(this, "z");
  }
  options;
  block;
  constructor(e) {
    this.options = e || $;
  }
  static passThroughHooks = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens", "emStrongMask"]);
  static passThroughHooksRespectAsync = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens"]);
  preprocess(e) {
    return e;
  }
  postprocess(e) {
    return e;
  }
  processAllTokens(e) {
    return e;
  }
  emStrongMask(e) {
    return e;
  }
  provideLexer(e = this.block) {
    return e ? y.lex : y.lexInline;
  }
  provideParser(e = this.block) {
    return e ? S.parse : S.parseInline;
  }
};
function F(l3, e) {
  if (Array.isArray(e)) for (let t = 0; t < e.length; t++) l3.push(e[t]);
  else l3.push(e);
}
__name(F, "F");
var ue = class {
  static {
    __name(this, "ue");
  }
  defaults = X();
  options = this.setOptions;
  parse = this.parseMarkdown(true);
  parseInline = this.parseMarkdown(false);
  Parser = S;
  Renderer = D;
  TextRenderer = j;
  Lexer = y;
  Tokenizer = I;
  Hooks = z;
  constructor(...e) {
    this.use(...e);
  }
  walkTokens(e, t) {
    let n2 = [];
    for (let r of e) switch (F(n2, t.call(this, r)), r.type) {
      case "table": {
        let s2 = r;
        for (let i of s2.header) F(n2, this.walkTokens(i.tokens, t));
        for (let i of s2.rows) for (let o of i) F(n2, this.walkTokens(o.tokens, t));
        break;
      }
      case "list": {
        let s2 = r;
        F(n2, this.walkTokens(s2.items, t));
        break;
      }
      default: {
        let s2 = r;
        this.defaults.extensions?.childTokens?.[s2.type] ? this.defaults.extensions.childTokens[s2.type].forEach((i) => {
          if (s2[i]) {
            let o = s2[i].flat(1 / 0);
            F(n2, this.walkTokens(o, t));
          }
        }) : s2.tokens && F(n2, this.walkTokens(s2.tokens, t));
      }
    }
    return n2;
  }
  use(...e) {
    let t = this.defaults.extensions || { renderers: /* @__PURE__ */ Object.create(null), childTokens: /* @__PURE__ */ Object.create(null) };
    return e.forEach((n2) => {
      let r = { ...n2 };
      if (r.async = this.defaults.async || r.async || false, n2.extensions && (n2.extensions.forEach((s2) => {
        if (!s2.name) throw new Error("extension name required");
        if ("renderer" in s2 && s2.renderer) {
          let i = s2.renderer, o = t.renderers[s2.name];
          o ? t.renderers[s2.name] = function(...a) {
            let p = i.apply(this, a);
            return p === false && (p = o.apply(this, a)), p;
          } : t.renderers[s2.name] = i;
        }
        if ("tokenizer" in s2 && s2.tokenizer) {
          if (!s2.level || s2.level !== "block" && s2.level !== "inline") throw new Error("extension level must be 'block' or 'inline'");
          let i = t[s2.level];
          i ? i.unshift(s2.tokenizer) : t[s2.level] = [s2.tokenizer], s2.start && (s2.level === "block" ? t.startBlock ? t.startBlock.push(s2.start) : t.startBlock = [s2.start] : s2.level === "inline" && (t.startInline ? t.startInline.push(s2.start) : t.startInline = [s2.start]));
        }
        "childTokens" in s2 && s2.childTokens && (t.childTokens[s2.name] = s2.childTokens);
      }), r.extensions = t), n2.renderer) {
        let s2 = this.defaults.renderer || new D(this.defaults);
        for (let i in n2.renderer) {
          if (!(i in s2)) throw new Error(`renderer '${i}' does not exist`);
          if (["options", "parser"].includes(i)) continue;
          let o = i, a = n2.renderer[o];
          if (a === void 0) continue;
          let p = s2[o];
          s2[o] = (...u) => {
            let d = a.apply(s2, u);
            return d === false && (d = p.apply(s2, u)), d === false ? "" : d ?? "";
          };
        }
        r.renderer = s2;
      }
      if (n2.tokenizer) {
        let s2 = this.defaults.tokenizer || new I(this.defaults);
        for (let i in n2.tokenizer) {
          if (!(i in s2)) throw new Error(`tokenizer '${i}' does not exist`);
          if (["options", "rules", "lexer"].includes(i)) continue;
          let o = i, a = n2.tokenizer[o];
          if (a === void 0) continue;
          let p = s2[o];
          s2[o] = (...u) => {
            let d = a.apply(s2, u);
            return d === false && (d = p.apply(s2, u)), d;
          };
        }
        r.tokenizer = s2;
      }
      if (n2.hooks) {
        let s2 = this.defaults.hooks || new z();
        for (let i in n2.hooks) {
          if (!(i in s2)) throw new Error(`hook '${i}' does not exist`);
          if (["options", "block"].includes(i)) continue;
          let o = i, a = n2.hooks[o];
          if (a === void 0) continue;
          let p = s2[o];
          if (z.passThroughHooks.has(i)) {
            let u = z.passThroughHooksRespectAsync.has(i);
            s2[o] = function(d) {
              let k = (this && typeof this == "object" ? "options" in this && this.options ? this : "lexer" in this ? this.lexer?.options?.hooks : void 0 : void 0) ?? s2;
              if (u && k.options.async) return (async () => {
                let c = await a.call(k, d);
                return p.call(k, c);
              })();
              let g = a.call(k, d);
              return p.call(k, g);
            };
          } else s2[o] = function(...u) {
            let d = this && typeof this == "object" && this.options ? this : s2;
            if (d.options.async) return (async () => {
              let g = await a.apply(d, u);
              return g === false && (g = await p.apply(d, u)), g;
            })();
            let k = a.apply(d, u);
            return k === false && (k = p.apply(d, u)), k;
          };
        }
        r.hooks = s2;
      }
      if (n2.walkTokens) {
        let s2 = this.defaults.walkTokens, i = n2.walkTokens;
        r.walkTokens = function(o) {
          let a = [];
          return F(a, i.call(this, o)), s2 && F(a, s2.call(this, o)), a;
        };
      }
      this.defaults = { ...this.defaults, ...r };
    }), this;
  }
  setOptions(e) {
    return this.defaults = { ...this.defaults, ...e }, this;
  }
  lexer(e, t) {
    return y.lex(e, t ?? this.defaults);
  }
  parser(e, t) {
    return S.parse(e, t ?? this.defaults);
  }
  parseMarkdown(e) {
    return (n2, r) => {
      let s2 = { ...r }, i = { ...this.defaults, ...s2 }, o = this.onError(!!i.silent, !!i.async);
      if (this.defaults.async === true && s2.async === false) return o(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
      if (typeof n2 > "u" || n2 === null) return o(new Error("marked(): input parameter is undefined or null"));
      if (typeof n2 != "string") return o(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n2) + ", string expected"));
      if (i.hooks && ((i.async || i.hooks !== this.defaults.hooks) && Object.getPrototypeOf(i.hooks) === z.prototype && (i.hooks = Object.assign(Object.create(z.prototype), i.hooks)), i.hooks.options = i, i.hooks.block = e), i.async) return (async () => {
        let a = i.hooks ? await i.hooks.preprocess(n2) : n2, u = await (i.hooks ? await i.hooks.provideLexer(e) : e ? y.lex : y.lexInline)(a, i), d = i.hooks ? await i.hooks.processAllTokens(u) : u;
        i.walkTokens && await Promise.all(this.walkTokens(d, i.walkTokens));
        let g = await (i.hooks ? await i.hooks.provideParser(e) : e ? S.parse : S.parseInline)(d, i);
        return i.hooks ? await i.hooks.postprocess(g) : g;
      })().catch(o);
      try {
        i.hooks && (n2 = i.hooks.preprocess(n2));
        let p = (i.hooks ? i.hooks.provideLexer(e) : e ? y.lex : y.lexInline)(n2, i);
        i.hooks && (p = i.hooks.processAllTokens(p)), i.walkTokens && this.walkTokens(p, i.walkTokens);
        let d = (i.hooks ? i.hooks.provideParser(e) : e ? S.parse : S.parseInline)(p, i);
        return i.hooks && (d = i.hooks.postprocess(d)), d;
      } catch (a) {
        return o(a);
      }
    };
  }
  onError(e, t) {
    return (n2) => {
      let r = n2 instanceof Error ? n2 : new Error(String(n2)), s2 = r.message + `
Please report this to https://github.com/markedjs/marked.`;
      if (e) {
        let i = "<p>An error occurred:</p><pre>" + P(s2, true) + "</pre>";
        return t ? Promise.resolve(i) : i;
      }
      try {
        r.message = s2;
      } catch {
      }
      if (t) return Promise.reject(r);
      throw r;
    };
  }
};
var U = new ue();
function T(l3, e) {
  return U.parse(l3, e);
}
__name(T, "T");
function xn(l3, e) {
  return U.parseInline(l3, e);
}
__name(xn, "xn");
T.options = T.setOptions = function(l3) {
  return U.setOptions(l3), T.defaults = U.defaults, Oe(T.defaults), T;
};
T.getDefaults = X;
T.defaults = $;
function mn(...l3) {
  return U.use(...l3), T.defaults = U.defaults, Oe(T.defaults), T;
}
__name(mn, "mn");
T.use = mn;
T.walkTokens = function(l3, e) {
  return U.walkTokens(l3, e);
};
T.parseInline = xn;
T.Parser = S;
T.parser = S.parse;
T.Renderer = D;
T.TextRenderer = j;
T.Lexer = y;
T.lexer = y.lex;
T.Tokenizer = I;
T.Hooks = z;
T.parse = T;
var lr = T.options;
var ur = T.setOptions;
var pr = T.walkTokens;
var cr = T.parseInline;
var dr = S.parse;
var gr = y.lex;

// src/crypto.ts
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual
} from "node:crypto";
function base64Url(buffer) {
  return buffer.toString("base64").replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
__name(base64Url, "base64Url");
function randomToken(bytes2 = 32) {
  return base64Url(randomBytes(bytes2));
}
__name(randomToken, "randomToken");
function sha256Base64Url(value) {
  return base64Url(createHash("sha256").update(value).digest());
}
__name(sha256Base64Url, "sha256Base64Url");
function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}
__name(sha256Hex, "sha256Hex");
function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
__name(safeEqual, "safeEqual");
function verifyPkce(challenge, verifier) {
  return safeEqual(challenge, sha256Base64Url(verifier));
}
__name(verifyPkce, "verifyPkce");
function keyFrom(secret) {
  return createHash("sha256").update(`octotek-login:${secret}`).digest();
}
__name(keyFrom, "keyFrom");
function seal(plaintext, secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(base64Url).join(".");
}
__name(seal, "seal");
function unseal(sealed, secret) {
  const [iv, tag, body] = sealed.split(".").map((part) => Buffer.from(part, "base64url"));
  if (!iv || !tag || !body) {
    throw new Error("sealed_value_malformed");
  }
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}
__name(unseal, "unseal");

// src/artifacts.ts
var ARTIFACT_TTL_MS = 30 * 24 * 60 * 6e4;
var MAX_ARTIFACT_CONTENT_BYTES = 10 * 1024 * 1024;
var MAX_ARTIFACT_BODY_BYTES = 11 * 1024 * 1024;
var PAGE_SIZE = 50;
var CONTENT_TYPES = ["text/html", "text/markdown"];
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}
__name(json, "json");
function errorJson(status, code) {
  return json(status, { error: code, code });
}
__name(errorJson, "errorJson");
function metadata(artifact) {
  return {
    version: 1,
    slug: artifact.slug,
    title: artifact.title,
    originalFileName: artifact.originalFileName,
    sourceContentType: artifact.sourceContentType,
    renderedContentType: "text/html",
    createdAt: new Date(artifact.createdAt).toISOString(),
    updatedAt: new Date(artifact.updatedAt).toISOString(),
    expiresAt: new Date(artifact.expiresAt).toISOString(),
    byteSize: artifact.byteSize,
    deletedAt: null
  };
}
__name(metadata, "metadata");
function item(artifact, link) {
  return { artifact: metadata(artifact), shareUrl: link(artifact.slug) };
}
__name(item, "item");
async function readWriteBody(request) {
  const text = await request.text();
  if (text.length > MAX_ARTIFACT_BODY_BYTES) {
    return errorJson(413, "artifact_too_large");
  }
  let body;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return errorJson(400, "invalid_json");
    }
    body = parsed;
  } catch {
    return errorJson(400, "invalid_json");
  }
  const { content, contentType, fileName, title } = body;
  if (typeof content !== "string" || typeof fileName !== "string" || !fileName.trim() || fileName.length > 512 || !CONTENT_TYPES.includes(contentType) || title !== void 0 && (typeof title !== "string" || title.length > 512)) {
    return errorJson(400, "invalid_artifact");
  }
  const byteSize = new TextEncoder().encode(content).byteLength;
  if (byteSize > MAX_ARTIFACT_CONTENT_BYTES) {
    return errorJson(413, "artifact_too_large");
  }
  return {
    content,
    contentType,
    fileName: fileName.trim(),
    title: typeof title === "string" && title.trim() ? title.trim() : null,
    byteSize
  };
}
__name(readWriteBody, "readWriteBody");
function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
__name(escapeHtml, "escapeHtml");
function renderArtifact(body) {
  if (body.contentType === "text/html") {
    return body.content;
  }
  const title = escapeHtml(body.title ?? body.fileName);
  const rendered = T.parse(body.content, { async: false, gfm: true });
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F6EDE6; color: #2A2530; }
main { max-width: 760px; margin: 0 auto; padding: 48px 24px 80px; }
a { color: #C8284B; }
pre { background: rgba(42,37,48,.06); padding: 12px 16px; border-radius: 8px; overflow-x: auto; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .9em; }
table { border-collapse: collapse; } th, td { border: 1px solid rgba(42,37,48,.2); padding: 6px 10px; }
img { max-width: 100%; }
blockquote { margin: 0; padding-left: 16px; border-left: 3px solid #F24E6E; color: rgba(42,37,48,.75); }
@media (prefers-color-scheme: dark) {
  body { background: #1E1A22; color: #F6EDE6; }
  a { color: #F7B6C8; }
  pre { background: rgba(246,237,230,.08); }
  th, td { border-color: rgba(246,237,230,.2); }
  blockquote { color: rgba(246,237,230,.75); }
}
</style>
</head>
<body><main>
${rendered}
</main></body>
</html>`;
}
__name(renderArtifact, "renderArtifact");
function editTokenMatches(artifact, token) {
  return token === null || safeEqual(artifact.editTokenHash, sha256Hex(token));
}
__name(editTokenMatches, "editTokenMatches");
var SLUG_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
async function handleArtifactApi(request, path, deps) {
  if (path !== "/v1/artifacts" && !path.startsWith("/v1/artifacts/")) {
    return null;
  }
  const { store, codeSecret, now } = deps;
  const slug = path === "/v1/artifacts" ? null : decodeURIComponent(path.slice("/v1/artifacts/".length));
  if (slug !== null && !SLUG_PATTERN.test(slug)) {
    return errorJson(404, "artifact_not_found");
  }
  const userId = await deps.requireUserId(request);
  const shareLink = /* @__PURE__ */ __name((artifactSlug) => deps.shareUrl(request, artifactSlug), "shareLink");
  if (slug === null && request.method === "GET") {
    const cursor = new URL(request.url).searchParams.get("cursor");
    const offset = cursor && /^\d{1,7}$/.test(cursor) ? Number(cursor) : 0;
    const rows = await store.list(userId, offset, PAGE_SIZE + 1);
    const page3 = rows.slice(0, PAGE_SIZE);
    return json(200, {
      artifacts: page3.map((row) => item(row, shareLink)),
      ...rows.length > PAGE_SIZE ? { nextCursor: String(offset + PAGE_SIZE) } : {}
    });
  }
  if (slug === null && request.method === "POST") {
    const idempotencyKey = request.headers.get("idempotency-key")?.trim().slice(0, 200) || null;
    if (idempotencyKey) {
      const existing = await store.findByIdempotencyKey(userId, idempotencyKey);
      if (existing) {
        return json(200, {
          ...item(existing, shareLink),
          editToken: unseal(existing.sealedEditToken, codeSecret)
        });
      }
    }
    const body = await readWriteBody(request);
    if (body instanceof Response) {
      return body;
    }
    const at2 = now();
    const editToken = randomToken(32);
    const artifact = {
      slug: randomToken(12),
      userId,
      title: body.title,
      originalFileName: body.fileName,
      sourceContentType: body.contentType,
      html: renderArtifact(body),
      byteSize: body.byteSize,
      sealedEditToken: seal(editToken, codeSecret),
      editTokenHash: sha256Hex(editToken),
      idempotencyKey,
      createdAt: at2,
      updatedAt: at2,
      expiresAt: at2 + ARTIFACT_TTL_MS
    };
    if (await store.insert(artifact) === "duplicate" && idempotencyKey) {
      const existing = await store.findByIdempotencyKey(userId, idempotencyKey);
      if (existing) {
        return json(200, {
          ...item(existing, shareLink),
          editToken: unseal(existing.sealedEditToken, codeSecret)
        });
      }
    }
    return json(201, { ...item(artifact, shareLink), editToken });
  }
  if (slug !== null && (request.method === "PUT" || request.method === "DELETE")) {
    const existing = await store.getSummary(slug);
    const editToken = request.headers.get("x-orca-edit-token");
    if (!existing || existing.userId !== userId) {
      return errorJson(404, "artifact_not_found");
    }
    if (!editTokenMatches(existing, editToken)) {
      return errorJson(403, "artifact_edit_token_invalid");
    }
    if (request.method === "DELETE") {
      await store.remove(slug);
      return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    }
    const body = await readWriteBody(request);
    if (body instanceof Response) {
      return body;
    }
    const at2 = now();
    const updated = await store.update(slug, {
      title: body.title,
      originalFileName: body.fileName,
      sourceContentType: body.contentType,
      html: renderArtifact(body),
      byteSize: body.byteSize,
      updatedAt: at2,
      expiresAt: at2 + ARTIFACT_TTL_MS
    });
    if (!updated) {
      return errorJson(404, "artifact_not_found");
    }
    return json(200, item(updated, shareLink));
  }
  return errorJson(405, "method_not_allowed");
}
__name(handleArtifactApi, "handleArtifactApi");
async function handleArtifactPage(request, path, deps, notFoundPage) {
  if (!path.startsWith("/a/") || request.method !== "GET" && request.method !== "HEAD") {
    return null;
  }
  return artifactPage(request, decodeURIComponent(path.slice(3)), deps, notFoundPage);
}
__name(handleArtifactPage, "handleArtifactPage");
async function handleShareHostRequest(request, path, deps, messagePage2) {
  const slug = path.startsWith("/a/") ? path.slice(3) : path.slice(1);
  if (request.method !== "GET" && request.method !== "HEAD" || slug.includes("/")) {
    return new Response("Not found", { status: 404 });
  }
  return artifactPage(request, decodeURIComponent(slug), deps, messagePage2);
}
__name(handleShareHostRequest, "handleShareHostRequest");
async function artifactPage(request, slug, deps, notFoundPage) {
  const artifact = SLUG_PATTERN.test(slug) ? await deps.store.get(slug) : null;
  if (!artifact || artifact.expiresAt <= deps.now()) {
    return new Response(
      notFoundPage("Link not available", "This shared page was removed or has expired."),
      {
        status: artifact ? 410 : 404,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:"
        }
      }
    );
  }
  return new Response(request.method === "HEAD" ? null : artifact.html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, max-age=60",
      "content-security-policy": "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex"
    }
  });
}
__name(artifactPage, "artifactPage");

// src/relay-token.ts
import { createHash as createHash2, hkdfSync } from "node:crypto";

// node_modules/@noble/hashes/_u64.js
var fromNumH = /* @__PURE__ */ __name((n2) => n2 / 2 ** 32 | 0, "fromNumH");
var fromNumL = /* @__PURE__ */ __name((n2) => n2 >>> 0, "fromNumL");
function setU64FromNum(view, byteOffset, n2, isLE) {
  const h2 = fromNumH(n2);
  const l3 = fromNumL(n2);
  view.setUint32(byteOffset, isLE ? l3 : h2, isLE);
  view.setUint32(byteOffset + 4, isLE ? h2 : l3, isLE);
}
__name(setU64FromNum, "setU64FromNum");

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
__name(isBytes, "isBytes");
var atitle = /* @__PURE__ */ __name((title) => title ? `"${title}" ` : "", "atitle");
function anumber(n2, title = "") {
  if (typeof n2 !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n2);
  if (!Number.isSafeInteger(n2) || n2 < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n2);
  return n2;
}
__name(anumber, "anumber");
function _checkOutputLength(length, title = "outputLen") {
  anumber(length, title);
  if (length >= 2 ** 29)
    throw new RangeError(atitle(title) + "expected fewer than 2^29 bytes");
  return length;
}
__name(_checkOutputLength, "_checkOutputLength");
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
  return value;
}
__name(abool, "abool");
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes2 = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes2 ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes2)
    throw new TypeError(message);
  throw new RangeError(message);
}
__name(abytes, "abytes");
function ahash(h2) {
  if (typeof h2 !== "function" || typeof h2.create !== "function")
    throw new TypeError("expected hash wrapped by utils.createHasher");
  if (Object.prototype.hasOwnProperty.call(h2, "tupleMode") && h2.tupleMode)
    throw new TypeError("expected a byte-stream hash");
  anumber(h2.outputLen);
  anumber(h2.blockLen);
  if (h2.outputLen < 1 || h2.blockLen < 1)
    throw new Error("hash blockLen / outputLen must be >= 1");
}
__name(ahash, "ahash");
function aexists(instance, checkFinished = true) {
  if (checkFinished !== true && checkFinished !== false)
    throw new TypeError('"checkFinished" expected boolean, got type=' + typeof checkFinished);
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
__name(aexists, "aexists");
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
__name(aoutput, "aoutput");
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
__name(clean, "clean");
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
__name(createView, "createView");
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes2) {
  abytes(bytes2);
  if (hasHexBuiltin)
    return bytes2.toHex();
  const batch = [];
  let hex = "";
  for (const byte of bytes2) {
    batch.push(hexes[byte]);
    if (batch.length === 4096) {
      hex += batch.join("");
      batch.length = 0;
    }
  }
  return hex + batch.join("");
}
__name(bytesToHex, "bytesToHex");
function asciiToBase16(ch) {
  return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
}
__name(asciiToBase16, "asciiToBase16");
function hexToBytes(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  if (hasHexBuiltin) {
    try {
      return Uint8Array.fromHex(hex);
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new RangeError(error.message);
      throw error;
    }
  }
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new RangeError("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex.charCodeAt(hi));
    const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex[hi] + hex[hi + 1];
      throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
__name(hexToBytes, "hexToBytes");
function concatBytes(...arrays) {
  let sum = 0;
  for (let i = 0; i < arrays.length; i++) {
    const a = arrays[i];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0; i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
__name(concatBytes, "concatBytes");
function _hashOnce(hash, message) {
  try {
    _checkOutputLength(hash.outputLen);
    return hash.update(message).digest();
  } catch (error) {
    hash.destroy();
    throw error;
  }
}
__name(_hashOnce, "_hashOnce");
function _digestOutput(hash) {
  let out;
  try {
    out = new Uint8Array(_checkOutputLength(hash.outputLen));
    hash.digestInto(out);
    return out;
  } catch (error) {
    if (out)
      clean(out);
    hash.destroy();
    throw error;
  }
}
__name(_digestOutput, "_digestOutput");
function _wrapShortHash(stateful, maxLen, direct, onlyDefaultOpts = false) {
  const U8_PROTOTYPE = Uint8Array.prototype;
  const GET_PROTOTYPE = Object.getPrototypeOf;
  const IS_VIEW = ArrayBuffer.isView;
  const HAS_OWN = Object.prototype.hasOwnProperty;
  const GET_TAG = Object.getOwnPropertyDescriptor(GET_PROTOTYPE(U8_PROTOTYPE), Symbol.toStringTag).get;
  const oneShot = /* @__PURE__ */ __name((msg, opts) => (
    // These intrinsic checks cannot invoke input-controlled code: Proxies fail isView before
    // getPrototypeOf, while subclasses, Buffer, cross-realm views, and forged metadata stay on the
    // stateful path. Passing all checks guarantees a plain Uint8Array, so abytes(msg) is skipped.
    onlyDefaultOpts && opts !== void 0 || !IS_VIEW(msg) || GET_PROTOTYPE(msg) !== U8_PROTOTYPE || GET_TAG.call(msg) !== "Uint8Array" || HAS_OWN.call(msg, "length") || HAS_OWN.call(msg, "buffer") || HAS_OWN.call(msg, "byteOffset") || HAS_OWN.call(msg, "byteLength") || msg.length > maxLen ? stateful(msg, opts) : direct(msg, msg.length)
  ), "oneShot");
  return Object.freeze(Object.assign(oneShot, stateful));
}
__name(_wrapShortHash, "_wrapShortHash");
function _initHasher(hashC, hashCons, info) {
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  if (info)
    Object.assign(hashC, info);
  return Object.freeze(hashC);
}
__name(_initHasher, "_initHasher");
function _createHasher(hashCons, info) {
  const hashC = /* @__PURE__ */ __name((msg, opts) => {
    const h2 = hashCons(opts);
    try {
      return h2.update(msg).digest();
    } catch (error) {
      h2.destroy();
      throw error;
    }
  }, "hashC");
  return _initHasher(hashC, hashCons, info);
}
__name(_createHasher, "_createHasher");
function randomBytes2(bytesLength = 32) {
  anumber(bytesLength, "bytesLength");
  const cr2 = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr2?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  if (bytesLength > 65536)
    throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
  return cr2.getRandomValues(new Uint8Array(bytesLength));
}
__name(randomBytes2, "randomBytes");
var oidNist = /* @__PURE__ */ __name((suffix) => ({
  // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
  // Larger suffix values would need base-128 OID encoding and a different length byte.
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
}), "oidNist");

// node_modules/@noble/hashes/_md.js
var HashMD = class {
  static {
    __name(this, "HashMD");
  }
  blockLen;
  outputLen;
  canXOF = false;
  padOffset;
  isLE;
  // For partial updates less than block size
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    anumber(blockLen, "blockLen");
    anumber(outputLen, "outputLen");
    anumber(padOffset, "padOffset");
    abool(isLE, "isLE");
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        if (len - pos < 2 * blockLen && data.byteLength - pos >= blockLen) {
          buffer.set(len === blockLen ? data : data.subarray(pos, pos + blockLen));
          this.process(view, 0);
          buffer.fill(0);
          pos += blockLen;
          processed = true;
          continue;
        }
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0, p = 0; i < outLen; i++, p += 4) {
      const w = state[i];
      if (isLE) {
        out[p] = w;
        out[p + 1] = w >>> 8;
        out[p + 2] = w >>> 16;
        out[p + 3] = w >>> 24;
      } else {
        out[p] = w >>> 24;
        out[p + 1] = w >>> 16;
        out[p + 2] = w >>> 8;
        out[p + 3] = w;
      }
    }
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
function _primeRoots(out, fn2, check) {
  let h2 = 0;
  for (let p = 2, i = 0; i < out.length; p++) {
    let d = 2;
    while (p % d)
      d++;
    if (d === p) {
      const w = fn2(p) % 1 * 2 ** 32 | 0;
      out[i++] = w;
      h2 = (h2 << 5) - h2 + w | 0;
    }
  }
  if (h2 !== check)
    throw new Error("invalid SHA2 constants");
  return out;
}
__name(_primeRoots, "_primeRoots");
var SHA256_IV = /* @__PURE__ */ _primeRoots(
  /* @__PURE__ */ new Uint32Array(8),
  Math.sqrt,
  -1516613119
);

// node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ _primeRoots(
  /* @__PURE__ */ new Int32Array(64),
  Math.cbrt,
  -366505483
);
var SHA256_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
var sha256OneShotBusy = false;
function setBig32(out, pos, word) {
  out[pos] = word >>> 24;
  out[pos + 1] = word >>> 16;
  out[pos + 2] = word >>> 8;
  out[pos + 3] = word;
}
__name(setBig32, "setBig32");
var SHA256_S = /* @__PURE__ */ new Int32Array(8);
function sha256Compress(S2, W2) {
  let A = S2[0], B2 = S2[1], C = S2[2], D2 = S2[3], E = S2[4], F2 = S2[5], G = S2[6], H = S2[7];
  let T1 = 0, T2 = 0;
  for (let i = 0; i < 64; i += 2) {
    const j2 = i & 15;
    let w0 = W2[j2];
    if (i >= 16) {
      const W15 = W2[j2 + 1 & 15], W22 = W2[j2 + 14 & 15];
      w0 = (w0 + ((W15 >>> 7 | W15 << 25) ^ (W15 >>> 18 | W15 << 14) ^ W15 >>> 3) | 0) + (W2[j2 + 9 & 15] + ((W22 >>> 17 | W22 << 15) ^ (W22 >>> 19 | W22 << 13) ^ W22 >>> 10) | 0) | 0;
      W2[j2] = w0;
    }
    T1 = ((H + SHA256_K[i] | 0) + w0 | 0) + (G ^ E & (F2 ^ G)) | 0;
    T1 = T1 + ((E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7)) | 0;
    T2 = ((A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10)) + (A & B2 ^ C & (A ^ B2)) | 0;
    H = G;
    G = F2;
    F2 = E;
    E = D2 + T1 | 0;
    D2 = C;
    C = B2;
    B2 = A;
    A = T1 + T2 | 0;
    const j1 = i + 1 & 15;
    let w1 = W2[j1];
    if (i >= 16) {
      const W15 = W2[j1 + 1 & 15], W22 = W2[j1 + 14 & 15];
      w1 = (w1 + ((W15 >>> 7 | W15 << 25) ^ (W15 >>> 18 | W15 << 14) ^ W15 >>> 3) | 0) + (W2[j1 + 9 & 15] + ((W22 >>> 17 | W22 << 15) ^ (W22 >>> 19 | W22 << 13) ^ W22 >>> 10) | 0) | 0;
      W2[j1] = w1;
    }
    T1 = ((H + SHA256_K[i + 1] | 0) + w1 | 0) + (G ^ E & (F2 ^ G)) | 0;
    T1 = T1 + ((E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7)) | 0;
    T2 = ((A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10)) + (A & B2 ^ C & (A ^ B2)) | 0;
    H = G;
    G = F2;
    F2 = E;
    E = D2 + T1 | 0;
    D2 = C;
    C = B2;
    B2 = A;
    A = T1 + T2 | 0;
  }
  S2[0] = A + S2[0] | 0;
  S2[1] = B2 + S2[1] | 0;
  S2[2] = C + S2[2] | 0;
  S2[3] = D2 + S2[3] | 0;
  S2[4] = E + S2[4] | 0;
  S2[5] = F2 + S2[5] | 0;
  S2[6] = G + S2[6] | 0;
  S2[7] = H + S2[7] | 0;
}
__name(sha256Compress, "sha256Compress");
function sha256OneShotCore(input, len, IV, outputLen, W2, S2) {
  S2.set(IV);
  for (let start = 0; ; start += 64) {
    const blockLen = Math.min(64, Math.max(0, len - start));
    let pos = 0;
    for (; pos + 4 <= blockLen; pos += 4) {
      const offset = start + pos;
      W2[pos >>> 2] = input[offset] << 24 | input[offset + 1] << 16 | input[offset + 2] << 8 | input[offset + 3];
    }
    for (let i = pos >>> 2; i < 16; i++)
      W2[i] = 0;
    let word = 0;
    let shift = 24;
    for (; pos < blockLen; pos++, shift -= 8)
      word |= input[start + pos] << shift;
    if (len >= start && blockLen < 64)
      W2[pos >>> 2] = word | 128 << shift;
    const last = len - start < 56;
    if (last)
      W2[15] = len * 8;
    sha256Compress(S2, W2);
    if (last)
      break;
  }
  const out = new Uint8Array(outputLen);
  for (let pos = 0; pos < outputLen; pos += 4)
    setBig32(out, pos, S2[pos >>> 2]);
  return out;
}
__name(sha256OneShotCore, "sha256OneShotCore");
function sha256HashOneShot(input, len, IV, outputLen) {
  const shared = !sha256OneShotBusy;
  const W2 = shared ? SHA256_W : new Int32Array(16);
  const S2 = shared ? SHA256_S : new Int32Array(8);
  if (shared)
    sha256OneShotBusy = true;
  try {
    return sha256OneShotCore(input, len, IV, outputLen, W2, S2);
  } finally {
    for (let i = 0; i < 16; i++)
      W2[i] = 0;
    for (let i = 0; i < 8; i++)
      S2[i] = 0;
    if (shared)
      sha256OneShotBusy = false;
  }
}
__name(sha256HashOneShot, "sha256HashOneShot");
function sha256Wrap(stateful, IV) {
  const outputLen = stateful.outputLen;
  return _wrapShortHash(stateful, 119, (input, len) => sha256HashOneShot(input, len, IV, outputLen));
}
__name(sha256Wrap, "sha256Wrap");
var SHA2_32B = class extends HashMD {
  static {
    __name(this, "SHA2_32B");
  }
  // Chaining value in one Int32Array(8), updated in place by the shared sha256Compress().
  S;
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    const S2 = new Int32Array(8);
    S2.set(IV);
    this.S = S2;
  }
  get() {
    return this.S;
  }
  _cloneInto(to) {
    (to ||= new this.constructor()).S.set(this.S);
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getInt32(offset, false);
    sha256Compress(this.S, SHA256_W);
  }
  roundClean() {
    for (let i = 0; i < 16; i++)
      SHA256_W[i] = 0;
  }
  destroy() {
    this.destroyed = true;
    this.buffer.fill(0);
    for (let i = 0; i < 8; i++)
      this.S[i] = 0;
  }
};
var _SHA256 = class extends SHA2_32B {
  static {
    __name(this, "_SHA256");
  }
  constructor() {
    super(32, SHA256_IV);
  }
};
var sha256 = /* @__PURE__ */ sha256Wrap(
  /* @__PURE__ */ _createHasher(() => new _SHA256(), /* @__PURE__ */ oidNist(1)),
  SHA256_IV
);

// node_modules/@noble/curves/utils.js
function aarray(item2, title, inner = () => {
}) {
  if (!Array.isArray(item2))
    throw new TypeError(`"${title}" expected array, got type=${typeof item2}`);
  for (let i = 0; i < item2.length; i++)
    inner(item2[i], `${title}[${i}]`);
  return item2;
}
__name(aarray, "aarray");
var abytes2 = /* @__PURE__ */ __name((value, length, title) => abytes(value, length, title), "abytes");
var anumber2 = anumber;
function astring(value, title = "") {
  if (typeof value !== "string") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected string, got type=" + typeof value);
  }
  return value;
}
__name(astring, "astring");
function aobject(value, title = "object") {
  if (value === null || typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value) || Object.prototype.toString.call(value) !== "[object Object]")
    throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
  return value;
}
__name(aobject, "aobject");
var hasOwn = /* @__PURE__ */ __name((o, k) => Object.prototype.hasOwnProperty.call(o, k), "hasOwn");
function _getOwnOption(options, key) {
  const o = options;
  if (hasOwn(o, key))
    return options[key];
  if (!(key in o))
    return void 0;
  for (let p = Object.getPrototypeOf(o); p !== null; p = Object.getPrototypeOf(p)) {
    if (!hasOwn(p, key))
      continue;
    if (p === Object.prototype)
      return void 0;
    throw new TypeError(`param "${String(key)}" is invalid: expected own property`);
  }
  return void 0;
}
__name(_getOwnOption, "_getOwnOption");
function afunction(value, title) {
  if (typeof value !== "function")
    throw new TypeError(`"${title}" is invalid: expected function, got ${typeof value}`);
  return value;
}
__name(afunction, "afunction");
var bytesToHex2 = bytesToHex;
var concatBytes2 = /* @__PURE__ */ __name((...arrays) => concatBytes(...arrays), "concatBytes");
var hexToBytes2 = /* @__PURE__ */ __name((hex) => hexToBytes(hex), "hexToBytes");
var isBytes2 = isBytes;
var randomBytes3 = /* @__PURE__ */ __name((bytesLength) => randomBytes2(bytesLength), "randomBytes");
var _0n = /* @__PURE__ */ BigInt(0);
var _1n = /* @__PURE__ */ BigInt(1);
var atitle2 = /* @__PURE__ */ __name((title) => title ? `"${title}" ` : "", "atitle");
function abool2(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle2(title) + "expected boolean, got type=" + typeof value);
  return value;
}
__name(abool2, "abool");
function abignumber(n2) {
  if (typeof n2 === "bigint") {
    if (!isPosBig(n2))
      throw new RangeError("positive bigint expected, got " + n2);
  } else
    anumber2(n2);
  return n2;
}
__name(abignumber, "abignumber");
function asafenumber(value, title = "") {
  if (typeof value !== "number") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected number, got type=" + typeof value);
  }
  if (!Number.isSafeInteger(value)) {
    const prefix = title && `"${title}" `;
    throw new RangeError(prefix + "expected safe integer, got " + value);
  }
}
__name(asafenumber, "asafenumber");
function numberToHexUnpadded(num) {
  const hex = abignumber(num).toString(16);
  return hex.length & 1 ? "0" + hex : hex;
}
__name(numberToHexUnpadded, "numberToHexUnpadded");
function hexToNumber(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  return hex === "" ? _0n : BigInt("0x" + hex);
}
__name(hexToNumber, "hexToNumber");
function bytesToNumberBE(bytes2) {
  return hexToNumber(bytesToHex(bytes2));
}
__name(bytesToNumberBE, "bytesToNumberBE");
function bytesToNumberLE(bytes2) {
  return hexToNumber(bytesToHex(copyBytes(abytes(bytes2)).reverse()));
}
__name(bytesToNumberLE, "bytesToNumberLE");
function numberToBytesBE(n2, len) {
  anumber(len);
  if (len === 0)
    throw new Error("zero output length is invalid");
  n2 = abignumber(n2);
  const expectedLen = len * 2;
  const hex = n2.toString(16);
  if (hex.length > expectedLen)
    throw new RangeError("number is too large");
  return hexToBytes(hex.padStart(expectedLen, "0"));
}
__name(numberToBytesBE, "numberToBytesBE");
function numberToBytesLE(n2, len) {
  return numberToBytesBE(n2, len).reverse();
}
__name(numberToBytesLE, "numberToBytesLE");
function copyBytes(bytes2) {
  return Uint8Array.from(abytes2(bytes2));
}
__name(copyBytes, "copyBytes");
function isPosBig(n2) {
  return typeof n2 === "bigint" && _0n <= n2;
}
__name(isPosBig, "isPosBig");
function inRange(n2, min, max) {
  return isPosBig(n2) && isPosBig(min) && isPosBig(max) && min <= n2 && n2 < max;
}
__name(inRange, "inRange");
function aInRange(title, n2, min, max) {
  if (!inRange(n2, min, max))
    throw new RangeError("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n2);
}
__name(aInRange, "aInRange");
function bitLen(n2) {
  if (n2 < _0n)
    throw new Error("expected non-negative bigint, got " + n2);
  return n2 === _0n ? 0 : n2.toString(2).length;
}
__name(bitLen, "bitLen");
var bitMask = /* @__PURE__ */ __name((n2) => {
  anumber2(n2, "n");
  return (_1n << BigInt(n2)) - _1n;
}, "bitMask");
function createHmacDrbg(hashLen, qByteLen, hmacFn) {
  anumber(hashLen, "hashLen");
  anumber(qByteLen, "qByteLen");
  if (typeof hmacFn !== "function")
    throw new TypeError("hmacFn must be a function");
  const u8n = /* @__PURE__ */ __name((len) => new Uint8Array(len), "u8n");
  const NULL = Uint8Array.of();
  const byte0 = Uint8Array.of(0);
  const byte1 = Uint8Array.of(1);
  const _maxDrbgIters = 1e3;
  let v = u8n(hashLen);
  let k = u8n(hashLen);
  let i = 0;
  const reset = /* @__PURE__ */ __name(() => {
    v.fill(1);
    k.fill(0);
    i = 0;
  }, "reset");
  const h2 = /* @__PURE__ */ __name((...msgs) => hmacFn(k, concatBytes2(v, ...msgs)), "h");
  const reseed = /* @__PURE__ */ __name((seed = NULL) => {
    k = h2(byte0, seed);
    v = h2();
    if (seed.length === 0)
      return;
    k = h2(byte1, seed);
    v = h2();
  }, "reseed");
  const gen = /* @__PURE__ */ __name(() => {
    if (i++ >= _maxDrbgIters)
      throw new Error("drbg: tried max amount of iterations");
    let len = 0;
    const out = [];
    while (len < qByteLen) {
      v = h2();
      const sl = v.slice();
      out.push(sl);
      len += v.length;
    }
    return concatBytes2(...out);
  }, "gen");
  const genUntil = /* @__PURE__ */ __name((seed, pred) => {
    reset();
    reseed(seed);
    let res = void 0;
    while ((res = pred(gen())) === void 0)
      reseed();
    reset();
    return res;
  }, "genUntil");
  return genUntil;
}
__name(createHmacDrbg, "createHmacDrbg");
function validateObject(object, fields = {}, optFields = {}, title = "object") {
  aobject(object, title);
  aobject(fields, "fields");
  aobject(optFields, "optFields");
  function checkField(fieldName, expectedType, isOpt) {
    const label = title === "object" ? `param "${String(fieldName)}"` : `"${title}.${String(fieldName)}"`;
    let val;
    if (!isOpt && expectedType === "function") {
      val = object[fieldName];
    } else {
      try {
        val = _getOwnOption(object, fieldName);
      } catch {
        throw new TypeError(`${label} is invalid: expected own property`);
      }
    }
    if (isOpt && val === void 0)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
  }
  __name(checkField, "checkField");
  const iter = /* @__PURE__ */ __name((f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt)), "iter");
  iter(fields, false);
  iter(optFields, true);
}
__name(validateObject, "validateObject");

// node_modules/@noble/curves/abstract/modular.js
var _0n2 = /* @__PURE__ */ BigInt(0);
var _1n2 = /* @__PURE__ */ BigInt(1);
var _2n = /* @__PURE__ */ BigInt(2);
var _3n = /* @__PURE__ */ BigInt(3);
var _4n = /* @__PURE__ */ BigInt(4);
var _5n = /* @__PURE__ */ BigInt(5);
var _7n = /* @__PURE__ */ BigInt(7);
var _8n = /* @__PURE__ */ BigInt(8);
var _9n = /* @__PURE__ */ BigInt(9);
var _15n = /* @__PURE__ */ BigInt(15);
var _16n = /* @__PURE__ */ BigInt(16);
var POW_WINDOWED_MIN = /* @__PURE__ */ BigInt("0x10000000000000000");
function mod(a, b) {
  if (b <= _0n2)
    throw new Error("mod: expected positive modulus, got " + b);
  const result = a % b;
  return result >= _0n2 ? result : b + result;
}
__name(mod, "mod");
function pow(num, power, modulo) {
  if (modulo <= _1n2)
    throw new Error("pow: expected modulus > 1, got " + modulo);
  if (typeof power !== "bigint")
    throw new TypeError("invalid exponent: expected bigint, got " + typeof power);
  if (power < _0n2)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n2)
    return _1n2;
  if (power === _1n2)
    return num;
  let d = num % modulo;
  if (d < _0n2)
    d += modulo;
  if (power < POW_WINDOWED_MIN) {
    let p2 = _1n2;
    while (power > _0n2) {
      if (power & _1n2)
        p2 = p2 * d % modulo;
      d = d * d % modulo;
      power >>= _1n2;
    }
    return p2;
  }
  const digits = [];
  while (power > _0n2) {
    digits.push(Number(power & _15n));
    power >>= _4n;
  }
  const table = new Array(16);
  table[0] = _1n2;
  table[1] = d;
  for (let i = 2; i < 16; i++)
    table[i] = table[i - 1] * d % modulo;
  let p = table[digits[digits.length - 1]];
  for (let w = digits.length - 2; w >= 0; w--) {
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    const digit = digits[w];
    if (digit !== 0)
      p = p * table[digit] % modulo;
  }
  return p;
}
__name(pow, "pow");
function invert(number, modulo) {
  if (number === _0n2)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _1n2)
    throw new Error("invert: expected modulus > 1, got " + modulo);
  let a = mod(number, modulo);
  let b = modulo;
  let x2 = _0n2, u = _1n2;
  while (a !== _0n2) {
    const q = b / a;
    const r = b - a * q;
    const m = x2 - u * q;
    b = a, a = r, x2 = u, u = m;
  }
  const gcd = b;
  if (gcd !== _1n2)
    throw new Error("invert: does not exist");
  return mod(x2, modulo);
}
__name(invert, "invert");
function invertCt(a, prime) {
  if (prime <= _1n2)
    throw new Error("invertCt: expected prime modulus > 1, got " + prime);
  const an2 = mod(a, prime);
  if (an2 === _0n2)
    throw new Error("invertCt: expected non-zero number");
  const inverse = pow(an2, prime - _2n, prime);
  if (mod(an2 * inverse, prime) !== _1n2)
    throw new Error("invertCt: does not exist");
  return inverse;
}
__name(invertCt, "invertCt");
function assertIsSquare(Fp, root, n2) {
  const F2 = Fp;
  if (!F2.eql(F2.sqr(root), n2))
    throw new Error("Cannot find square root");
}
__name(assertIsSquare, "assertIsSquare");
function aoddModulus(order, fnName) {
  if ((order & _1n2) === _0n2)
    throw new Error(fnName + ": expected odd modulus, got " + order);
}
__name(aoddModulus, "aoddModulus");
function sqrt3mod4(Fp, n2) {
  const F2 = Fp;
  const p1div4 = (F2.ORDER + _1n2) / _4n;
  const root = F2.pow(n2, p1div4);
  assertIsSquare(F2, root, n2);
  return root;
}
__name(sqrt3mod4, "sqrt3mod4");
function sqrt5mod8(Fp, n2) {
  const F2 = Fp;
  const p5div8 = (F2.ORDER - _5n) / _8n;
  const n22 = F2.mul(n2, _2n);
  const v = F2.pow(n22, p5div8);
  const nv = F2.mul(n2, v);
  const i = F2.mul(F2.mul(nv, _2n), v);
  const root = F2.mul(nv, F2.sub(i, F2.ONE));
  assertIsSquare(F2, root, n2);
  return root;
}
__name(sqrt5mod8, "sqrt5mod8");
function sqrt9mod16(P2) {
  const Fp_ = Field(P2);
  const tn2 = tonelliShanks(P2);
  const c1 = tn2(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn2(Fp_, c1);
  const c3 = tn2(Fp_, Fp_.neg(c1));
  const c4 = (P2 + _7n) / _16n;
  return ((Fp, n2) => {
    const F2 = Fp;
    let tv1 = F2.pow(n2, c4);
    let tv2 = F2.mul(tv1, c1);
    const tv3 = F2.mul(tv1, c2);
    const tv4 = F2.mul(tv1, c3);
    const e1 = F2.eql(F2.sqr(tv2), n2);
    const e2 = F2.eql(F2.sqr(tv3), n2);
    tv1 = F2.cmov(tv1, tv2, e1);
    tv2 = F2.cmov(tv4, tv3, e2);
    const e3 = F2.eql(F2.sqr(tv2), n2);
    const root = F2.cmov(tv1, tv2, e3);
    assertIsSquare(F2, root, n2);
    return root;
  });
}
__name(sqrt9mod16, "sqrt9mod16");
function tonelliShanks(P2) {
  if (P2 < _3n)
    throw new Error("sqrt is not defined for small field");
  aoddModulus(P2, "tonelliShanks");
  let Q2 = P2 - _1n2;
  let S2 = 0;
  while (Q2 % _2n === _0n2) {
    Q2 /= _2n;
    S2++;
  }
  let Z = _2n;
  const _Fp = Field(P2);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S2 === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q2);
  const Q1div2 = (Q2 + _1n2) / _2n;
  return /* @__PURE__ */ __name(function tonelliSlow(Fp, n2) {
    const F2 = Fp;
    if (F2.is0(n2))
      return n2;
    if (FpLegendre(F2, n2) !== 1)
      throw new Error("Cannot find square root");
    let M2 = S2;
    let c = F2.mul(F2.ONE, cc);
    let t = F2.pow(n2, Q2);
    let R = F2.pow(n2, Q1div2);
    while (!F2.eql(t, F2.ONE)) {
      if (F2.is0(t))
        throw new Error("Cannot find square root: probably non-prime P");
      let i = 1;
      let t_tmp = F2.sqr(t);
      while (!F2.eql(t_tmp, F2.ONE)) {
        i++;
        t_tmp = F2.sqr(t_tmp);
        if (i === M2)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n2 << BigInt(M2 - i - 1);
      const b = F2.pow(c, exponent);
      M2 = i;
      c = F2.sqr(b);
      t = F2.mul(t, c);
      R = F2.mul(R, b);
    }
    return R;
  }, "tonelliSlow");
}
__name(tonelliShanks, "tonelliShanks");
function FpSqrt(P2) {
  aoddModulus(P2, "Fp.sqrt");
  if (P2 % _4n === _3n)
    return sqrt3mod4;
  if (P2 % _8n === _5n)
    return sqrt5mod8;
  if (P2 % _16n === _9n)
    return sqrt9mod16(P2);
  return tonelliShanks(P2);
}
__name(FpSqrt, "FpSqrt");
var FIELD_FIELDS = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField(field) {
  aobject(field, "field");
  if (typeof field.ORDER !== "bigint")
    throw new TypeError('param "ORDER" is invalid: expected bigint, got ' + typeof field.ORDER);
  asafenumber(field.BYTES, "BYTES");
  asafenumber(field.BITS, "BITS");
  for (const name of FIELD_FIELDS)
    afunction(field[name], "field." + name);
  if (field.BYTES < 1 || field.BITS < 1)
    throw new Error("invalid field: expected BYTES/BITS > 0");
  if (field.ORDER <= _1n2)
    throw new Error("invalid field: expected ORDER > 1, got " + field.ORDER);
  return field;
}
__name(validateField, "validateField");
function FpInvertBatch(Fp, nums, passZero = false) {
  validateField(Fp);
  aarray(nums, "nums");
  abool2(passZero, "passZero");
  const F2 = Fp;
  const inverted = new Array(nums.length).fill(passZero ? F2.ZERO : void 0);
  const multipliedAcc = nums.reduce((acc, num, i) => {
    if (F2.is0(num))
      return acc;
    inverted[i] = acc;
    return F2.mul(acc, num);
  }, F2.ONE);
  const invertedAcc = F2.inv(multipliedAcc);
  nums.reduceRight((acc, num, i) => {
    if (F2.is0(num))
      return acc;
    inverted[i] = F2.mul(acc, inverted[i]);
    return F2.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
__name(FpInvertBatch, "FpInvertBatch");
function FpLegendre(Fp, n2) {
  validateField(Fp);
  const F2 = Fp;
  aoddModulus(F2.ORDER, "FpLegendre");
  const p1mod2 = (F2.ORDER - _1n2) / _2n;
  const powered = F2.pow(n2, p1mod2);
  const yes = F2.eql(powered, F2.ONE);
  const zero = F2.eql(powered, F2.ZERO);
  const no = F2.eql(powered, F2.neg(F2.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
__name(FpLegendre, "FpLegendre");
function nLength(n2, nBitLength) {
  if (nBitLength !== void 0)
    anumber2(nBitLength);
  if (n2 <= _0n2)
    throw new Error("invalid n length: expected positive n, got " + n2);
  if (nBitLength !== void 0 && nBitLength < 1)
    throw new Error("invalid n length: expected positive bit length, got " + nBitLength);
  const bits = bitLen(n2);
  if (nBitLength !== void 0 && nBitLength < bits)
    throw new Error(`invalid n length: expected nBitLength (${nBitLength}) >= bitLen(n) (${bits})`);
  const _nBitLength = nBitLength !== void 0 ? nBitLength : bits;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}
__name(nLength, "nLength");
var FIELD_SQRT = /* @__PURE__ */ new WeakMap();
var _Field = class {
  static {
    __name(this, "_Field");
  }
  ORDER;
  BITS;
  BYTES;
  isLE;
  ZERO = _0n2;
  ONE = _1n2;
  _lengths;
  _mod;
  constructor(ORDER, opts = {}) {
    if (ORDER <= _1n2)
      throw new Error("invalid field: expected ORDER > 1, got " + ORDER);
    let _nbitLength = void 0;
    this.isLE = false;
    validateObject(opts, {}, {
      BITS: "number",
      sqrt: "function",
      isLE: "boolean",
      allowedLengths: "object",
      modFromBytes: "boolean"
    });
    const BITS = _getOwnOption(opts, "BITS");
    const sqrt = _getOwnOption(opts, "sqrt");
    const isLE = _getOwnOption(opts, "isLE");
    const allowedLengths = _getOwnOption(opts, "allowedLengths");
    const modFromBytes = _getOwnOption(opts, "modFromBytes");
    if (typeof BITS === "number")
      _nbitLength = BITS;
    if (typeof sqrt === "function")
      Object.defineProperty(this, "sqrt", { value: sqrt, enumerable: true });
    if (typeof isLE === "boolean")
      this.isLE = isLE;
    if (allowedLengths)
      this._lengths = Object.freeze(allowedLengths.slice());
    if (typeof modFromBytes === "boolean")
      this._mod = modFromBytes;
    const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
    if (nByteLength > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    this.ORDER = ORDER;
    this.BITS = nBitLength;
    this.BYTES = nByteLength;
    Object.freeze(this);
  }
  create(num) {
    return mod(num, this.ORDER);
  }
  isValid(num) {
    if (typeof num !== "bigint")
      throw new TypeError("invalid field element: expected bigint, got " + typeof num);
    return _0n2 <= num && num < this.ORDER;
  }
  is0(num) {
    return num === _0n2;
  }
  // is valid and invertible
  isValidNot0(num) {
    return !this.is0(num) && this.isValid(num);
  }
  isOdd(num) {
    return (num & _1n2) === _1n2;
  }
  neg(num) {
    return mod(-num, this.ORDER);
  }
  eql(lhs, rhs) {
    return lhs === rhs;
  }
  sqr(num) {
    return mod(num * num, this.ORDER);
  }
  add(lhs, rhs) {
    return mod(lhs + rhs, this.ORDER);
  }
  sub(lhs, rhs) {
    return mod(lhs - rhs, this.ORDER);
  }
  mul(lhs, rhs) {
    return mod(lhs * rhs, this.ORDER);
  }
  pow(num, power) {
    return pow(num, power, this.ORDER);
  }
  div(lhs, rhs) {
    return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
  }
  // Same as above, but doesn't normalize
  sqrN(num) {
    return num * num;
  }
  addN(lhs, rhs) {
    return lhs + rhs;
  }
  subN(lhs, rhs) {
    return lhs - rhs;
  }
  mulN(lhs, rhs) {
    return lhs * rhs;
  }
  inv(num) {
    return invert(num, this.ORDER);
  }
  sqrt(num) {
    let sqrt = FIELD_SQRT.get(this);
    if (!sqrt)
      FIELD_SQRT.set(this, sqrt = FpSqrt(this.ORDER));
    return sqrt(this, num);
  }
  toBytes(num) {
    return this.isLE ? numberToBytesLE(num, this.BYTES) : numberToBytesBE(num, this.BYTES);
  }
  fromBytes(bytes2, skipValidation = false) {
    abytes2(bytes2);
    abool2(skipValidation, "skipValidation");
    const { _lengths: allowedLengths, BYTES, isLE, ORDER, _mod: modFromBytes } = this;
    if (allowedLengths) {
      if (bytes2.length < 1 || !allowedLengths.includes(bytes2.length) || bytes2.length > BYTES) {
        throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes2.length);
      }
      const padded = new Uint8Array(BYTES);
      padded.set(bytes2, isLE ? 0 : padded.length - bytes2.length);
      bytes2 = padded;
    }
    if (bytes2.length !== BYTES)
      throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes2.length);
    let scalar = isLE ? bytesToNumberLE(bytes2) : bytesToNumberBE(bytes2);
    if (modFromBytes)
      scalar = mod(scalar, ORDER);
    if (!skipValidation) {
      if (!this.isValid(scalar))
        throw new Error("invalid field element: outside of range 0..ORDER");
    }
    return scalar;
  }
  // TODO: we don't need it here, move out to separate fn
  invertBatch(lst) {
    return FpInvertBatch(this, lst, true);
  }
  // We can't move this out because Fp6, Fp12 implement it
  // and it's unclear what to return in there.
  cmov(a, b, condition) {
    abool2(condition, "condition");
    return condition ? b : a;
  }
};
function Field(ORDER, opts = {}) {
  Object.freeze(_Field.prototype);
  return new _Field(ORDER, opts);
}
__name(Field, "Field");
function getFieldBytesLength(fieldOrder) {
  if (typeof fieldOrder !== "bigint")
    throw new Error("field order must be bigint");
  if (fieldOrder <= _1n2)
    throw new Error("field order must be greater than 1");
  const bitLength = bitLen(fieldOrder - _1n2);
  return Math.ceil(bitLength / 8);
}
__name(getFieldBytesLength, "getFieldBytesLength");
function getMinHashLength(fieldOrder) {
  const length = getFieldBytesLength(fieldOrder);
  return length + Math.ceil(length / 2);
}
__name(getMinHashLength, "getMinHashLength");
function mapHashToField(key, fieldOrder, isLE = false) {
  abytes2(key);
  abool2(isLE, "isLE");
  const len = key.length;
  const fieldLen = getFieldBytesLength(fieldOrder);
  const minLen = Math.max(getMinHashLength(fieldOrder), 16);
  if (len < minLen || len > 1024)
    throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
  const num = isLE ? bytesToNumberLE(key) : bytesToNumberBE(key);
  const reduced = mod(num, fieldOrder - _1n2) + _1n2;
  return isLE ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
}
__name(mapHashToField, "mapHashToField");

// node_modules/@noble/curves/abstract/curve.js
var _0n3 = /* @__PURE__ */ BigInt(0);
var _1n3 = /* @__PURE__ */ BigInt(1);
var _4n2 = /* @__PURE__ */ BigInt(4);
var BLIND_BYTES = 16;
var BLIND_BITS = 128;
var FW_WINDOW = 5;
var TABLE_BYTES_MAX = /* @__PURE__ */ (() => 2 ** 31)();
function validatePointCons(Point) {
  const pc = Point;
  if (typeof pc !== "function")
    throw new TypeError('"Point" expected constructor, got type=' + typeof Point);
  afunction(pc.fromAffine, "Point.fromAffine");
  afunction(pc.fromBytes, "Point.fromBytes");
  afunction(pc.fromHex, "Point.fromHex");
  aobject(pc.BASE, "Point.BASE");
  aobject(pc.ZERO, "Point.ZERO");
  validateField(pc.Fp);
  validateField(pc.Fn);
}
__name(validatePointCons, "validatePointCons");
function normalizeZ(c, points) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
  return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
__name(normalizeZ, "normalizeZ");
function validateW(W2, bits, min = 1) {
  anumber2(W2, "windowSize");
  if (W2 < min || W2 > bits)
    throw new RangeError("invalid window size, expected [" + min + ".." + bits + "], got W=" + W2);
}
__name(validateW, "validateW");
function validateTableBytes(numPoints, fpBytes) {
  const bytes2 = numPoints * (4 * fpBytes + 128);
  if (bytes2 > TABLE_BYTES_MAX)
    throw new RangeError("invalid window size: table would need ~" + Math.ceil(bytes2 / 2 ** 20) + " MiB, max " + TABLE_BYTES_MAX / 2 ** 20 + " MiB");
}
__name(validateTableBytes, "validateTableBytes");
function probeRandomBytes(randomBytes4, length) {
  if (randomBytes4 === void 0)
    return void 0;
  afunction(randomBytes4, "randomBytes");
  try {
    const probe = randomBytes4(length);
    if (!isBytes2(probe) || probe.length !== length)
      return void 0;
  } catch {
    return void 0;
  }
  return randomBytes4;
}
__name(probeRandomBytes, "probeRandomBytes");
function validateMSMPoints(points, c) {
  aarray(points, "points");
  points.forEach((p, i) => {
    if (!(p instanceof c))
      throw new Error("invalid point at index " + i);
  });
}
__name(validateMSMPoints, "validateMSMPoints");
function validateMSMScalars(scalars, field, maxScalar) {
  if (!Array.isArray(scalars))
    throw new Error("array of scalars expected");
  scalars.forEach((s2, i) => {
    const ok = maxScalar === void 0 ? field.isValid(s2) : isPosBig(s2) && s2 < maxScalar;
    if (!ok)
      throw new Error("invalid scalar at index " + i);
  });
}
__name(validateMSMScalars, "validateMSMScalars");
var pointWindowSizes = /* @__PURE__ */ new WeakMap();
function getWindowSize(P2) {
  return pointWindowSizes.get(P2) || 1;
}
__name(getWindowSize, "getWindowSize");
function oddMultiples(p, size) {
  const dbl = p.double();
  const t = [p];
  for (let j2 = 1; j2 < size; j2++)
    t.push(t[j2 - 1].add(dbl));
  return t;
}
__name(oddMultiples, "oddMultiples");
function wnafDigits(n2, W2) {
  const size = 2 ** W2;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const d = [];
  while (n2 > _0n3) {
    let w = 0;
    if (n2 & _1n3) {
      w = Number(n2 & mask);
      if (w >= half)
        w -= size;
      n2 -= BigInt(w);
    }
    d.push(w);
    n2 >>= _1n3;
  }
  return d;
}
__name(wnafDigits, "wnafDigits");
function signedWindowDigits(n2, W2, windows) {
  const size = 2 ** W2;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const shiftBy = BigInt(W2);
  const d = [];
  for (let w = 0; w < windows; w++) {
    let v = Number(n2 & mask);
    n2 >>= shiftBy;
    if (v > half) {
      v -= size;
      n2 += _1n3;
    }
    d.push(v);
  }
  if (n2 !== _0n3)
    throw new Error("invalid wnaf");
  return d;
}
__name(signedWindowDigits, "signedWindowDigits");
function wnafWalk(zero, tables, digits) {
  let max = 0;
  for (const d of digits)
    max = Math.max(max, d.length);
  let acc = zero;
  for (let bit = max - 1; bit >= 0; bit--) {
    if (bit !== max - 1)
      acc = acc.double();
    for (let i = 0; i < digits.length; i++) {
      const w = digits[i][bit];
      if (w) {
        const item2 = tables[i][Math.abs(w) - 1 >> 1];
        acc = acc.add(w < 0 ? item2.negate() : item2);
      }
    }
  }
  return acc;
}
__name(wnafWalk, "wnafWalk");
var ScalarMultiplier = class {
  static {
    __name(this, "ScalarMultiplier");
  }
  Point;
  BASE;
  ZERO;
  randomBytes;
  wnafPrecomputes = /* @__PURE__ */ new WeakMap();
  baseCanBeBlinded;
  bits;
  // Parametrized with a given Point class (not individual point)
  constructor(Point, randomBytes4) {
    validatePointCons(Point);
    this.randomBytes = probeRandomBytes(randomBytes4, BLIND_BYTES);
    this.Point = Point;
    this.BASE = Point.BASE;
    this.ZERO = Point.ZERO;
    this.bits = Point.Fn.BITS;
  }
  /**
   * Creates a signed fixed-window wNAF precomputation table: for every window w, the
   * multiples `[1..2^(W−1)]⋅2^(w⋅W)⋅P`, flattened. All doublings are baked into the table,
   * so cached multiplication is additions-only. `windows = ceil(bits/W) + 1`: the extra
   * window absorbs the final carry of signed-digit recoding.
   * For a 256-bit curve and W=6, the table is 44⋅32 = 1408 points.
   * @param point - Point instance
   * @param W - window size
   * @param bits - scalar bitlength the table must cover
   */
  buildWnafTable(point, W2, bits) {
    const windows = Math.ceil(bits / W2) + 1;
    const half = 2 ** (W2 - 1);
    const comp = [];
    let base = point;
    for (let w = 0; w < windows; w++) {
      let acc = base;
      for (let i = 0; i < half; i++) {
        comp.push(acc);
        acc = acc.add(base);
      }
      base = comp[comp.length - 1].double();
    }
    return { W: W2, bits, windows, comp };
  }
  /**
   * Implements ec multiplication using precomputed signed fixed-window wNAF tables.
   * Constant-time: fixed window count with one table addition per window — zero digits feed
   * the fake accumulator — and no doublings; the lookup scans the whole window slice.
   * Scalar bounds are validated by the public entry points ({@link ScalarMultiplier.mulCT},
   * {@link ScalarMultiplier.mulCTBlinded}, {@link ScalarMultiplier.mulUnsafe});
   * signedWindowDigits throws if `n` exceeds the table.
   * @returns real and fake (for const-time) points
   */
  wnafCachedCT(precomputes, n2) {
    const { W: W2, windows, comp } = precomputes;
    const half = 2 ** (W2 - 1);
    const digits = signedWindowDigits(n2, W2, windows);
    let p = this.ZERO;
    let f = this.BASE;
    for (let w = 0; w < windows; w++) {
      const digit = digits[w];
      const start = w * half;
      const idx = Math.abs(digit) - 1;
      let sel = comp[start];
      for (let i = 1; i < half; i++)
        sel = i === idx ? comp[start + i] : sel;
      const neg = sel.negate();
      if (digit === 0)
        f = f.add(comp[start]);
      else
        p = p.add(digit < 0 ? neg : sel);
    }
    return { p, f };
  }
  // Cache key is point identity plus (W, bits); at most two entries exist per point (public-width
  // `Fn.BITS` and blinded `Fn.BITS + BLIND_BITS`). Callers must not reuse the same point with
  // incompatible `transform(...)` layouts and expect a separate cache entry.
  getWnafPrecomputes(W2, point, bits, transform) {
    let entries = this.wnafPrecomputes.get(point);
    let comp = entries?.find((entry) => entry.W === W2 && entry.bits === bits);
    if (!comp) {
      comp = this.buildWnafTable(point, W2, bits);
      if (typeof transform === "function")
        comp = { ...comp, comp: transform(comp.comp) };
      if (!entries) {
        entries = [];
        this.wnafPrecomputes.set(point, entries);
      }
      entries.push(comp);
    }
    return comp;
  }
  assertPoint(point) {
    if (!(point instanceof this.Point))
      throw new TypeError('"point" expected Point instance, got type=' + typeof point);
  }
  // Shared prologue of the constant-time entry points. Rejects scalar 0: in key/signature-style
  // callers a zero scalar means broken upstream plumbing, and concrete Points already reject it.
  // Uses inRange instead of Fn.isValidNot0: validateField() only certifies the arithmetic subset.
  validateMulInput(point, scalar) {
    this.assertPoint(point);
    if (!inRange(scalar, _1n3, this.Point.Fn.ORDER))
      throw new Error("invalid scalar");
  }
  // Constant-time dispatch shared by mulCT / mulCTBlinded. Un-precomputed points (W===1, e.g.
  // ECDH peer keys) skip building a throwaway cached table in favor of a small fixed-window
  // multiply. `n` must be < 2^bits.
  runCT(point, n2, bits, transform) {
    const W2 = getWindowSize(point);
    if (W2 === 1)
      return this.fixedWindowCT(point, n2, bits);
    return this.wnafCachedCT(this.getWnafPrecomputes(W2, point, bits, transform), n2);
  }
  mulCT(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    return this.runCT(point, scalar, this.bits, transform);
  }
  mulCTBlinded(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    if (this.randomBytes === void 0)
      throw new Error("randomBytes is required for scalar blinding");
    const bits = this.Point.Fn.BITS + BLIND_BITS;
    const blind = this.randomBytes(BLIND_BYTES);
    if (!isBytes2(blind) || blind.length !== BLIND_BYTES)
      throw new Error("randomBytes returned invalid byte array");
    blind[0] = blind[0] & 63 | 128;
    const n2 = scalar + bytesToNumberBE(blind) * this.Point.Fn.ORDER;
    return this.runCT(point, n2, bits, transform);
  }
  /**
   * Constant-time multiplication `n*point` for an un-precomputed point, via a small fixed window.
   * A cached wNAF table only pays off when reused; a flat 2^FW_WINDOW table (`size-1` adds) is
   * far cheaper to build for a single use. The point-operation sequence is independent of `n`:
   * build the table, then per window exactly FW_WINDOW doublings, a data-oblivious scan over
   * every table entry, and one addition (adds the identity when the window digit is 0 — never
   * skipped).
   *
   * `n` must be `< 2^bits`. Assumes complete addition (adding the identity costs the same as any
   * add), which holds for the Weierstrass/Edwards point types used here. The table is left in
   * projective form (no normalizeZ): normalizing this small a table costs more than the
   * mixed-add savings it would buy for a single multiply.
   * @returns real point `p`; `f` duplicates it only to match {@link wnafCachedCT}'s return shape
   * (this path needs no fake accumulator — its op-count is already scalar-independent).
   */
  fixedWindowCT(point, n2, bits) {
    const W2 = FW_WINDOW;
    const size = 1 << W2;
    const mask = bitMask(W2);
    const table = new Array(size);
    table[0] = this.ZERO;
    for (let i = 1; i < size; i++)
      table[i] = table[i - 1].add(point);
    const windows = Math.ceil(bits / W2);
    let acc = this.ZERO;
    for (let window = windows - 1; window >= 0; window--) {
      if (window !== windows - 1)
        for (let d = 0; d < W2; d++)
          acc = acc.double();
      const digit = Number(n2 >> BigInt(window * W2) & mask);
      let sel = table[0];
      for (let i = 1; i < size; i++)
        sel = i === digit ? table[i] : sel;
      acc = acc.add(sel);
    }
    return { p: acc, f: acc };
  }
  shouldBlind(point, cofactor) {
    if (this.randomBytes === void 0)
      return false;
    if (cofactor === _1n3)
      return true;
    if (point !== this.BASE)
      return false;
    if (this.baseCanBeBlinded === void 0)
      this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0();
    return this.baseCanBeBlinded;
  }
  mulSecret(point, scalar, cofactor, transform) {
    return this.shouldBlind(point, cofactor) ? this.mulCTBlinded(point, scalar, transform) : this.mulCT(point, scalar, transform);
  }
  mulUnsafe(point, scalar, transform) {
    this.assertPoint(point);
    if (!isPosBig(scalar))
      throw new Error("invalid scalar");
    const W2 = getWindowSize(point);
    if (W2 === 1 || scalar >= this.Point.Fn.ORDER)
      return mulAddUnsafe(this.Point, [point], [scalar], true);
    const precomputes = this.getWnafPrecomputes(W2, point, this.bits, transform);
    return this.wnafCachedCT(precomputes, scalar).p;
  }
  // Remembers the window size used for precomputed wNAF multiplication of the given point
  // and drops any previously built tables. Usually only the base point is precomputed.
  // W=1 resets the point to the un-precomputed (table-less) paths.
  // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
  setWindowSize(point, W2) {
    this.assertPoint(point);
    validateW(W2, this.bits);
    const windows = Math.ceil((this.bits + BLIND_BITS) / W2) + 1;
    validateTableBytes(windows * 2 ** (W2 - 1), this.Point.Fp.BYTES);
    pointWindowSizes.set(point, W2);
    this.wnafPrecomputes.delete(point);
  }
  // True when a window size is set: tables themselves are built lazily on first multiply.
  hasWindowSize(point) {
    return getWindowSize(point) !== 1;
  }
};
function mulAddUnsafe(c, points, scalars, allowOversized = false) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  abool2(allowOversized, "allowOversized");
  validateMSMScalars(scalars, c.Fn, allowOversized ? c.Fn.ORDER ** _4n2 : void 0);
  if (points.length !== scalars.length)
    throw new Error("arrays of points and scalars must have equal length");
  const tables = points.map((p) => oddMultiples(p, 4));
  const digits = scalars.map((n2) => wnafDigits(n2, 4));
  return wnafWalk(c.ZERO, tables, digits);
}
__name(mulAddUnsafe, "mulAddUnsafe");
function createField(order, field, isLE) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField(field);
    return field;
  } else {
    return Field(order, { isLE });
  }
}
__name(createField, "createField");
function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
  if (type !== "weierstrass" && type !== "edwards")
    throw new Error('expected curve type "weierstrass" or "edwards"');
  if (FpFnLE === void 0)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  validateObject(curveOpts);
  const _b = type === "weierstrass" ? "b" : "d";
  const own = {};
  for (const p of ["p", "n", "h", "Gx", "Gy", "a", _b]) {
    const val = _getOwnOption(CURVE, p);
    if (val !== void 0)
      own[p] = val;
  }
  for (const p of ["p", "n", "h"]) {
    const val = own[p];
    if (!(isPosBig(val) && val !== _0n3))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField(own.p, _getOwnOption(curveOpts, "Fp"), FpFnLE);
  const Fn = createField(own.n, _getOwnOption(curveOpts, "Fn"), FpFnLE);
  for (const p of ["Gx", "Gy", "a", _b]) {
    if (!Fp.isValid(own[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze({ ...CURVE, ...own });
  return { CURVE, Fp, Fn };
}
__name(createCurveFields, "createCurveFields");
function createKeygen(randomSecretKey, getPublicKey) {
  return /* @__PURE__ */ __name(function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  }, "keygen");
}
__name(createKeygen, "createKeygen");

// node_modules/@noble/hashes/hmac.js
var _HMAC = class {
  static {
    __name(this, "_HMAC");
  }
  oHash;
  iHash;
  blockLen;
  outputLen;
  canXOF = false;
  finished = false;
  destroyed = false;
  constructor(hash, key) {
    ahash(hash);
    abytes(key, void 0, "key");
    this.iHash = hash.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("expected Hash instance");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    let hashedKey;
    let oHash;
    try {
      if (key.length > blockLen) {
        const keyHash = hash.create();
        try {
          hashedKey = new Uint8Array(_checkOutputLength(keyHash.outputLen));
          keyHash.update(key).digestInto(hashedKey);
        } finally {
          keyHash.destroy();
        }
      }
      pad.set(hashedKey ?? key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      oHash.update(pad);
    } catch (error) {
      this.iHash.destroy();
      oHash?.destroy();
      throw error;
    } finally {
      clean(pad);
      if (hashedKey)
        clean(hashedKey);
    }
  }
  update(buf) {
    aexists(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const buf = out.subarray(0, this.outputLen);
    this.iHash.digestInto(buf);
    this.oHash.update(buf);
    this.oHash.digestInto(buf);
    this.destroy();
  }
  digest() {
    aexists(this);
    return _digestOutput(this);
  }
  _cloneInto(to) {
    const existing = to;
    to ||= Object.create(Object.getPrototypeOf(this), {});
    const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.canXOF = canXOF;
    to.oHash = oHash._cloneInto(existing?.oHash);
    to.iHash = iHash._cloneInto(existing?.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac = /* @__PURE__ */ (() => {
  const hmac_ = /* @__PURE__ */ __name(((hash, key, message) => _hashOnce(new _HMAC(hash, key), message)), "hmac_");
  hmac_.create = (hash, key) => new _HMAC(hash, key);
  return hmac_;
})();

// node_modules/@noble/curves/abstract/der.js
var _0n4 = /* @__PURE__ */ BigInt(0);
var DERErr = class extends Error {
  static {
    __name(this, "DERErr");
  }
  constructor(m = "") {
    super(m);
  }
};
var _DER = {
  // asn.1 DER encoding utils
  Err: DERErr,
  // Basic building block is TLV (Tag-Length-Value)
  _tlv: {
    encode: /* @__PURE__ */ __name((tag, data) => {
      const { Err: E } = _DER;
      asafenumber(tag, "tag");
      if (tag < 0 || tag > 255)
        throw new E("tlv.encode: wrong tag");
      astring(data, "data");
      if (data.length & 1)
        throw new E("tlv.encode: unpadded data");
      const dataLen = data.length / 2;
      const len = numberToHexUnpadded(dataLen);
      if (len.length / 2 & 128)
        throw new E("tlv.encode: long form length too big");
      const lenLen = dataLen > 127 ? numberToHexUnpadded(len.length / 2 | 128) : "";
      const t = numberToHexUnpadded(tag);
      return t + lenLen + len + data;
    }, "encode"),
    // v - value, l - left bytes (unparsed)
    decode(tag, data) {
      const { Err: E } = _DER;
      data = abytes2(data, void 0, "DER data");
      let pos = 0;
      if (tag < 0 || tag > 255)
        throw new E("tlv.decode: wrong tag");
      if (data.length < 2 || data[pos++] !== tag)
        throw new E("tlv.decode: wrong tlv");
      const first = data[pos++];
      const isLong = !!(first & 128);
      let length = 0;
      if (!isLong)
        length = first;
      else {
        const lenLen = first & 127;
        if (!lenLen)
          throw new E("tlv.decode(long): indefinite length not supported");
        if (lenLen > 4)
          throw new E("tlv.decode(long): byte length is too big");
        const lengthBytes = data.subarray(pos, pos + lenLen);
        if (lengthBytes.length !== lenLen)
          throw new E("tlv.decode: length bytes not complete");
        if (lengthBytes[0] === 0)
          throw new E("tlv.decode(long): zero leftmost byte");
        for (const b of lengthBytes)
          length = length << 8 | b;
        pos += lenLen;
        if (length < 128)
          throw new E("tlv.decode(long): not minimal encoding");
      }
      const v = data.subarray(pos, pos + length);
      if (v.length !== length)
        throw new E("tlv.decode: wrong value length");
      return { v, l: data.subarray(pos + length) };
    }
  },
  // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
  // since we always use positive integers here. It must always be empty:
  // - add zero byte if exists
  // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
  _int: {
    encode(num) {
      const { Err: E } = _DER;
      abignumber(num);
      if (num < _0n4)
        throw new E("integer: negative integers are not allowed");
      let hex = numberToHexUnpadded(num);
      if (Number.parseInt(hex[0], 16) & 8)
        hex = "00" + hex;
      if (hex.length & 1)
        throw new E("unexpected DER parsing assertion: unpadded hex");
      return hex;
    },
    decode(data) {
      const { Err: E } = _DER;
      if (data.length < 1)
        throw new E("invalid signature integer: empty");
      if (data[0] & 128)
        throw new E("invalid signature integer: negative");
      if (data.length > 1 && data[0] === 0 && !(data[1] & 128))
        throw new E("invalid signature integer: unnecessary leading zero");
      return bytesToNumberBE(data);
    }
  },
  toSig(bytes2, maxScalarBytes) {
    const { Err: E, _int: int, _tlv: tlv } = _DER;
    if (maxScalarBytes !== void 0) {
      anumber2(maxScalarBytes, "maxScalarBytes");
      if (maxScalarBytes < 1)
        throw new E("invalid signature: maxScalarBytes must be positive");
    }
    const data = abytes2(bytes2, void 0, "signature");
    const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
    if (seqLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
    const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
    if (sLeftBytes.length)
      throw new E("invalid signature: left bytes after parsing");
    if (maxScalarBytes !== void 0 && (rBytes.length > maxScalarBytes || sBytes.length > maxScalarBytes))
      throw new E("invalid signature: integer too large");
    return { r: int.decode(rBytes), s: int.decode(sBytes) };
  },
  hexFromSig(sig) {
    const { _tlv: tlv, _int: int } = _DER;
    validateObject(sig, { r: "bigint", s: "bigint" }, {}, "sig");
    const rs = tlv.encode(2, int.encode(sig.r));
    const ss = tlv.encode(2, int.encode(sig.s));
    const seq = rs + ss;
    return tlv.encode(48, seq);
  }
};
var DER = /* @__PURE__ */ (() => {
  Object.freeze(_DER._tlv);
  Object.freeze(_DER._int);
  return Object.freeze(_DER);
})();

// node_modules/@noble/curves/abstract/weierstrass.js
var divNearest = /* @__PURE__ */ __name((num, den) => (num + (num >= 0 ? den : -den) / _2n2) / den, "divNearest");
function _splitEndoScalar(k, basis, n2) {
  aInRange("scalar", k, _0n5, n2);
  const [[a1, b1], [a2, b2]] = basis;
  const c1 = divNearest(b2 * k, n2);
  const c2 = divNearest(-b1 * k, n2);
  let k1 = k - c1 * a1 - c2 * a2;
  let k2 = -c1 * b1 - c2 * b2;
  const k1neg = k1 < _0n5;
  const k2neg = k2 < _0n5;
  if (k1neg)
    k1 = -k1;
  if (k2neg)
    k2 = -k2;
  const MAX_NUM = bitMask(Math.ceil(bitLen(n2) / 2)) + _1n4;
  if (k1 < _0n5 || k1 >= MAX_NUM || k2 < _0n5 || k2 >= MAX_NUM) {
    throw new Error("splitScalar (endomorphism): failed for k");
  }
  return { k1neg, k1, k2neg, k2 };
}
__name(_splitEndoScalar, "_splitEndoScalar");
function validateSigFormat(format) {
  if (typeof format !== "string")
    throw new TypeError("Signature format must be a string, got type=" + typeof format);
  if (!["compact", "recovered", "der"].includes(format))
    throw new RangeError('Signature format must be "compact", "recovered", or "der"');
  return format;
}
__name(validateSigFormat, "validateSigFormat");
function validateSigOpts(opts, def) {
  validateObject(opts);
  const optsn = {};
  for (let optName of Object.keys(def)) {
    const value = _getOwnOption(opts, optName);
    optsn[optName] = value === void 0 ? def[optName] : value;
  }
  abool2(optsn.lowS, "lowS");
  abool2(optsn.prehash, "prehash");
  if (optsn.format !== void 0)
    validateSigFormat(optsn.format);
  return optsn;
}
__name(validateSigOpts, "validateSigOpts");
var _0n5 = /* @__PURE__ */ BigInt(0);
var _1n4 = /* @__PURE__ */ BigInt(1);
var _2n2 = /* @__PURE__ */ BigInt(2);
var _3n2 = /* @__PURE__ */ BigInt(3);
var _4n3 = /* @__PURE__ */ BigInt(4);
function weierstrass(params, extraOpts = {}) {
  const validated = createCurveFields("weierstrass", params, extraOpts);
  const Fp = validated.Fp;
  const Fn = validated.Fn;
  let CURVE = validated.CURVE;
  const { h: cofactor, n: CURVE_ORDER } = CURVE;
  validateObject(extraOpts, {}, {
    allowInfinityPoint: "boolean",
    clearCofactor: "function",
    isTorsionFree: "function",
    fromBytes: "function",
    toBytes: "function",
    endo: "object",
    randomBytes: "function"
  });
  const endoOpts = _getOwnOption(extraOpts, "endo");
  const allowInfinityPoint = _getOwnOption(extraOpts, "allowInfinityPoint");
  const clearCofactor = _getOwnOption(extraOpts, "clearCofactor");
  const isTorsionFree = _getOwnOption(extraOpts, "isTorsionFree");
  const fromBytes = _getOwnOption(extraOpts, "fromBytes");
  const toBytes = _getOwnOption(extraOpts, "toBytes");
  const randomBytes4 = _getOwnOption(extraOpts, "randomBytes") ?? randomBytes3;
  let endo;
  if (endoOpts) {
    const beta = _getOwnOption(endoOpts, "beta");
    const basises = _getOwnOption(endoOpts, "basises");
    if (!Fp.is0(CURVE.a) || typeof beta !== "bigint" || !Array.isArray(basises)) {
      throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    }
    endo = { beta, basises: basises.map((basis) => [...basis]) };
  }
  const lengths = getWLengths(Fp, Fn);
  function assertCompressionIsSupported() {
    if (!Fp.isOdd)
      throw new Error("compression is not supported: Field does not have .isOdd()");
  }
  __name(assertCompressionIsSupported, "assertCompressionIsSupported");
  function pointToBytes(_c, point, isCompressed) {
    if (point.is0()) {
      if (!allowInfinityPoint)
        throw new RangeError("bad point: ZERO");
      return Uint8Array.of(0);
    }
    const { x: x2, y: y2 } = point.toAffine();
    const bx = Fp.toBytes(x2);
    abool2(isCompressed, "isCompressed");
    if (isCompressed) {
      assertCompressionIsSupported();
      const hasEvenY = !Fp.isOdd(y2);
      return concatBytes2(pprefix(hasEvenY), bx);
    } else {
      return concatBytes2(Uint8Array.of(4), bx, Fp.toBytes(y2));
    }
  }
  __name(pointToBytes, "pointToBytes");
  function pointFromBytes(bytes2) {
    abytes2(bytes2, void 0, "Point");
    const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
    const length = bytes2.length;
    const head = bytes2[0];
    const tail = bytes2.subarray(1);
    if (allowInfinityPoint && length === 1 && head === 0)
      return { x: Fp.ZERO, y: Fp.ZERO };
    if (length === comp && (head === 2 || head === 3)) {
      const x2 = Fp.fromBytes(tail);
      if (!Fp.isValid(x2))
        throw new RangeError("bad point: is not on curve, wrong x");
      const y2 = weierstrassEquation(x2);
      let y3;
      try {
        y3 = Fp.sqrt(y2);
      } catch (sqrtError) {
        const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
        throw new RangeError("bad point: is not on curve, sqrt error" + err);
      }
      if (Fp.is0(y3))
        throw new RangeError("bad point: y=0");
      assertCompressionIsSupported();
      const evenY = Fp.isOdd(y3);
      const evenH = (head & 1) === 1;
      if (evenH !== evenY)
        y3 = Fp.neg(y3);
      return { x: x2, y: y3 };
    } else if (length === uncomp && head === 4) {
      const L = Fp.BYTES;
      const x2 = Fp.fromBytes(tail.subarray(0, L));
      const y2 = Fp.fromBytes(tail.subarray(L, L * 2));
      if (!isValidXY(x2, y2))
        throw new RangeError("bad point: is not on curve");
      if (Fp.is0(y2))
        throw new RangeError("bad point: y=0");
      return { x: x2, y: y2 };
    } else {
      throw new RangeError(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
    }
  }
  __name(pointFromBytes, "pointFromBytes");
  const encodePoint = toBytes === void 0 ? pointToBytes : toBytes;
  const decodePoint = fromBytes === void 0 ? pointFromBytes : fromBytes;
  const b3 = Fp.mul(CURVE.b, _3n2);
  const mulA = Fp.is0(CURVE.a) ? (_) => Fp.ZERO : (x2) => Fp.mul(CURVE.a, x2);
  const isAm3 = Fp.eql(CURVE.a, Fp.neg(Fp.mul(Fp.ONE, _3n2)));
  const B2 = CURVE.b;
  function weierstrassEquation(x2) {
    const x22 = Fp.sqr(x2);
    const x3 = Fp.mul(x22, x2);
    return Fp.add(Fp.add(x3, Fp.mul(x2, CURVE.a)), CURVE.b);
  }
  __name(weierstrassEquation, "weierstrassEquation");
  function isValidXY(x2, y2) {
    const left = Fp.sqr(y2);
    const right = weierstrassEquation(x2);
    return Fp.eql(left, right);
  }
  __name(isValidXY, "isValidXY");
  if (!isValidXY(CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n3);
  const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
  if (Fp.is0(Fp.add(_4a3, _27b2)))
    throw new Error("bad curve params: a or b");
  function acoord(title, n2, banZero = false) {
    if (!Fp.isValid(n2) || banZero && Fp.is0(n2))
      throw new RangeError(`bad point coordinate ${title}`);
    return typeof n2 === "object" && n2 !== null ? Fp.create(n2) : n2;
  }
  __name(acoord, "acoord");
  function aprjpoint(other) {
    if (!(other instanceof Point))
      throw new Error("Weierstrass Point expected");
  }
  __name(aprjpoint, "aprjpoint");
  function splitEndoScalarN(k) {
    if (!endo || !endo.basises)
      throw new Error("no endo");
    return _splitEndoScalar(k, endo.basises, Fn.ORDER);
  }
  __name(splitEndoScalarN, "splitEndoScalarN");
  function pushWnafPair(points, scalars, p, k) {
    if (!Fn.isValid(k))
      throw new RangeError("invalid scalar: out of range");
    if (endo) {
      const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(k);
      const psi = new Point(Fp.mul(p.X, endo.beta), p.Y, p.Z);
      points.push(k1neg ? p.negate() : p, k2neg ? psi.negate() : psi);
      scalars.push(k1, k2);
    } else {
      points.push(p);
      scalars.push(k);
    }
  }
  __name(pushWnafPair, "pushWnafPair");
  const validityCache = /* @__PURE__ */ new WeakSet();
  class Point {
    static {
      __name(this, "Point");
    }
    static BASE = new Point(CURVE.Gx, CURVE.Gy, Fp.ONE);
    static ZERO = new Point(Fp.ZERO, Fp.ONE, Fp.ZERO);
    static Fp = Fp;
    static Fn = Fn;
    X;
    Y;
    Z;
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    constructor(X2, Y2, Z) {
      this.X = acoord("x", X2);
      this.Y = acoord("y", Y2, true);
      this.Z = acoord("z", Z);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    static fromAffine(p) {
      const { x: x2, y: y2 } = p || {};
      if (!p || !Fp.isValid(x2) || !Fp.isValid(y2))
        throw new Error("invalid affine point");
      if (p instanceof Point)
        throw new Error("projective point not allowed");
      if (Fp.is0(x2) && Fp.is0(y2))
        return Point.ZERO;
      return new Point(x2, y2, Fp.ONE);
    }
    static fromBytes(bytes2) {
      const P2 = Point.fromAffine(decodePoint(abytes2(bytes2, void 0, "point")));
      P2.assertValidity();
      return P2;
    }
    static fromHex(hex) {
      return Point.fromBytes(hexToBytes2(hex));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    /**
     * @param isLazy - true will defer table computation until the first multiplication
     */
    precompute(windowSize = 6, isLazy = true) {
      abool2(isLazy, "isLazy");
      wnaf.setWindowSize(this, windowSize);
      if (!isLazy)
        this.multiply(_3n2);
      return this;
    }
    // TODO: return `this`
    /** A point on curve is valid if it conforms to equation. */
    assertValidity() {
      const p = this;
      if (p.is0()) {
        if (allowInfinityPoint && Fp.is0(p.X) && Fp.is0(p.Z))
          return;
        throw new RangeError("bad point: ZERO");
      }
      if (validityCache.has(p))
        return;
      const { X: X2, Y: Y2, Z } = p;
      const Z2 = Fp.sqr(Z);
      const left = Fp.mul(Fp.sqr(Y2), Z);
      const X3 = Fp.mul(Fp.sqr(X2), X2);
      const right = Fp.add(Fp.add(X3, mulA(Fp.mul(X2, Z2))), Fp.mul(CURVE.b, Fp.mul(Z2, Z)));
      if (!Fp.eql(left, right))
        throw new RangeError("bad point: equation left != right");
      if (!p.isTorsionFree())
        throw new RangeError("bad point: not in prime-order subgroup");
      validityCache.add(p);
    }
    hasEvenY() {
      const { y: y2 } = this.toAffine();
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
      return !Fp.isOdd(y2);
    }
    /** Compare one point to another. */
    equals(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
      const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
      return U1 && U2;
    }
    /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
    negate() {
      return new Point(this.X, Fp.neg(this.Y), this.Z);
    }
    // Renes-Costello-Batina exception-free doubling formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 3
    // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
    double() {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      if (isAm3) {
        let t02 = Fp.sqr(X1), t12 = Fp.sqr(Y1), t22 = Fp.sqr(Z1);
        let t32 = Fp.mul(X1, Y1);
        t32 = Fp.addN(t32, t32);
        let Z32 = Fp.mul(X1, Z1);
        Z32 = Fp.addN(Z32, Z32);
        let Y32 = Fp.mul(B2, t22);
        Y32 = Fp.subN(Y32, Z32);
        let X32 = Fp.addN(Y32, Y32);
        Y32 = Fp.addN(X32, Y32);
        X32 = Fp.subN(t12, Y32);
        Y32 = Fp.addN(t12, Y32);
        Y32 = Fp.mul(X32, Y32);
        X32 = Fp.mul(X32, t32);
        t32 = Fp.addN(t22, t22);
        t22 = Fp.addN(t22, t32);
        Z32 = Fp.mul(B2, Z32);
        Z32 = Fp.subN(Z32, t22);
        Z32 = Fp.subN(Z32, t02);
        t32 = Fp.addN(Z32, Z32);
        Z32 = Fp.addN(Z32, t32);
        t32 = Fp.addN(t02, t02);
        t02 = Fp.addN(t32, t02);
        t02 = Fp.subN(t02, t22);
        t02 = Fp.mul(t02, Z32);
        Y32 = Fp.add(Y32, t02);
        t02 = Fp.mul(Y1, Z1);
        t02 = Fp.addN(t02, t02);
        Z32 = Fp.mul(t02, Z32);
        X32 = Fp.sub(X32, Z32);
        Z32 = Fp.mul(t02, t12);
        Z32 = Fp.add(Z32, Z32);
        Z32 = Fp.add(Z32, Z32);
        return new Point(X32, Y32, Z32);
      }
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X1);
      let t1 = Fp.mul(Y1, Y1);
      let t2 = Fp.mul(Z1, Z1);
      let t3 = Fp.mul(X1, Y1);
      t3 = Fp.add(t3, t3);
      Z3 = Fp.mul(X1, Z1);
      Z3 = Fp.add(Z3, Z3);
      X3 = mulA(Z3);
      Y3 = Fp.mul(b3, t2);
      Y3 = Fp.add(X3, Y3);
      X3 = Fp.sub(t1, Y3);
      Y3 = Fp.add(t1, Y3);
      Y3 = Fp.mul(X3, Y3);
      X3 = Fp.mul(t3, X3);
      Z3 = Fp.mul(b3, Z3);
      t2 = mulA(t2);
      t3 = Fp.sub(t0, t2);
      t3 = mulA(t3);
      t3 = Fp.add(t3, Z3);
      Z3 = Fp.add(t0, t0);
      t0 = Fp.add(Z3, t0);
      t0 = Fp.add(t0, t2);
      t0 = Fp.mul(t0, t3);
      Y3 = Fp.add(Y3, t0);
      t2 = Fp.mul(Y1, Z1);
      t2 = Fp.add(t2, t2);
      t0 = Fp.mul(t2, t3);
      X3 = Fp.sub(X3, t0);
      Z3 = Fp.mul(t2, t1);
      Z3 = Fp.add(Z3, Z3);
      Z3 = Fp.add(Z3, Z3);
      return new Point(X3, Y3, Z3);
    }
    // Renes-Costello-Batina exception-free addition formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 1
    // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
    add(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      if (isAm3) {
        let t02 = Fp.mul(X1, X2), t12 = Fp.mul(Y1, Y2), t22 = Fp.mul(Z1, Z2);
        let t32 = Fp.addN(X1, Y1);
        let t42 = Fp.addN(X2, Y2);
        t32 = Fp.mul(t32, t42);
        t42 = Fp.addN(t02, t12);
        t32 = Fp.subN(t32, t42);
        t42 = Fp.addN(Y1, Z1);
        let X32 = Fp.addN(Y2, Z2);
        t42 = Fp.mul(t42, X32);
        X32 = Fp.addN(t12, t22);
        t42 = Fp.subN(t42, X32);
        X32 = Fp.addN(X1, Z1);
        let Y32 = Fp.addN(X2, Z2);
        X32 = Fp.mul(X32, Y32);
        Y32 = Fp.addN(t02, t22);
        Y32 = Fp.subN(X32, Y32);
        let Z32 = Fp.mul(B2, t22);
        X32 = Fp.subN(Y32, Z32);
        Z32 = Fp.addN(X32, X32);
        X32 = Fp.addN(X32, Z32);
        Z32 = Fp.subN(t12, X32);
        X32 = Fp.addN(t12, X32);
        Y32 = Fp.mul(B2, Y32);
        t12 = Fp.addN(t22, t22);
        t22 = Fp.addN(t12, t22);
        Y32 = Fp.subN(Y32, t22);
        Y32 = Fp.subN(Y32, t02);
        t12 = Fp.addN(Y32, Y32);
        Y32 = Fp.addN(t12, Y32);
        t12 = Fp.addN(t02, t02);
        t02 = Fp.addN(t12, t02);
        t02 = Fp.subN(t02, t22);
        t12 = Fp.mul(t42, Y32);
        t22 = Fp.mul(t02, Y32);
        Y32 = Fp.mul(X32, Z32);
        Y32 = Fp.add(Y32, t22);
        X32 = Fp.mul(t32, X32);
        X32 = Fp.sub(X32, t12);
        Z32 = Fp.mul(t42, Z32);
        t12 = Fp.mul(t32, t02);
        Z32 = Fp.add(Z32, t12);
        return new Point(X32, Y32, Z32);
      }
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X2);
      let t1 = Fp.mul(Y1, Y2);
      let t2 = Fp.mul(Z1, Z2);
      let t3 = Fp.add(X1, Y1);
      let t4 = Fp.add(X2, Y2);
      t3 = Fp.mul(t3, t4);
      t4 = Fp.add(t0, t1);
      t3 = Fp.sub(t3, t4);
      t4 = Fp.add(X1, Z1);
      let t5 = Fp.add(X2, Z2);
      t4 = Fp.mul(t4, t5);
      t5 = Fp.add(t0, t2);
      t4 = Fp.sub(t4, t5);
      t5 = Fp.add(Y1, Z1);
      X3 = Fp.add(Y2, Z2);
      t5 = Fp.mul(t5, X3);
      X3 = Fp.add(t1, t2);
      t5 = Fp.sub(t5, X3);
      Z3 = mulA(t4);
      X3 = Fp.mul(b3, t2);
      Z3 = Fp.add(X3, Z3);
      X3 = Fp.sub(t1, Z3);
      Z3 = Fp.add(t1, Z3);
      Y3 = Fp.mul(X3, Z3);
      t1 = Fp.add(t0, t0);
      t1 = Fp.add(t1, t0);
      t2 = mulA(t2);
      t4 = Fp.mul(b3, t4);
      t1 = Fp.add(t1, t2);
      t2 = Fp.sub(t0, t2);
      t2 = mulA(t2);
      t4 = Fp.add(t4, t2);
      t0 = Fp.mul(t1, t4);
      Y3 = Fp.add(Y3, t0);
      t0 = Fp.mul(t5, t4);
      X3 = Fp.mul(t3, X3);
      X3 = Fp.sub(X3, t0);
      t0 = Fp.mul(t3, t1);
      Z3 = Fp.mul(t5, Z3);
      Z3 = Fp.add(Z3, t0);
      return new Point(X3, Y3, Z3);
    }
    subtract(other) {
      aprjpoint(other);
      return this.add(other.negate());
    }
    is0() {
      return this.equals(Point.ZERO);
    }
    /**
     * Constant time multiplication.
     * Uses precomputed tables (signed fixed-window wNAF) when available.
     * Uses scalar blinding and avoids endomorphism splitting in the secret-scalar path.
     * @param scalar - by which the point would be multiplied
     * @returns New point
     */
    multiply(scalar) {
      if (!Fn.isValidNot0(scalar))
        throw new RangeError("invalid scalar: out of range");
      const { p, f } = wnaf.mulSecret(this, scalar, cofactor, normalize);
      return normalize([p, f])[0];
    }
    /**
     * Non-constant-time multiplication. Uses width-4 wNAF with GLV endomorphism splitting
     * when available (two half-width scalars sharing one halved doubling chain).
     * It's faster, but should only be used when you don't care about
     * an exposed secret key e.g. sig verification, which works over *public* keys.
     */
    multiplyUnsafe(scalar) {
      const p = this;
      const sc = scalar;
      if (!Fn.isValid(sc))
        throw new RangeError("invalid scalar: out of range");
      if (sc === _0n5 || p.is0())
        return Point.ZERO;
      if (sc === _1n4)
        return p;
      if (wnaf.hasWindowSize(this))
        return wnaf.mulUnsafe(p, sc, normalize);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, p, sc);
      return mulAddUnsafe(Point, points, scalars);
    }
    /**
     * Non-constant-time double-scalar multiplication `a⋅this + b⋅other` (Strauss–Shamir).
     * Both walks share one doubling chain via {@link mulAddUnsafe}, and GLV endomorphism
     * (when available) halves the chain again by splitting each scalar into two half-width
     * parts. Used by ECDSA verification and public-key recovery for `R = u1⋅G + u2⋅P`.
     * Only for public scalars.
     */
    mulAddUnsafe(a, other, b) {
      aprjpoint(other);
      const points = [];
      const scalars = [];
      pushWnafPair(points, scalars, this, a);
      pushWnafPair(points, scalars, other, b);
      return mulAddUnsafe(Point, points, scalars);
    }
    /**
     * Converts Projective point to affine (x, y) coordinates.
     * (X, Y, Z) ∋ (x=X/Z, y=Y/Z).
     * @param invertedZ - Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
     */
    toAffine(invertedZ) {
      const p = this;
      let iz = invertedZ;
      if (iz != null && !Fp.isValid(iz))
        throw new RangeError('"invertedZ" expected valid field element');
      const { X: X2, Y: Y2, Z } = p;
      if (Fp.eql(Z, Fp.ONE))
        return { x: X2, y: Y2 };
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.ONE : Fp.inv(Z);
      const x2 = Fp.mul(X2, iz);
      const y2 = Fp.mul(Y2, iz);
      const zz = Fp.mul(Z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x: x2, y: y2 };
    }
    /**
     * Checks whether Point is free of torsion elements (is in prime subgroup).
     * Always torsion-free for cofactor=1 curves.
     */
    isTorsionFree() {
      if (cofactor === _1n4)
        return true;
      if (isTorsionFree)
        return isTorsionFree(Point, this);
      return wnaf.mulUnsafe(this, CURVE_ORDER).is0();
    }
    clearCofactor() {
      if (cofactor === _1n4)
        return this;
      if (clearCofactor)
        return clearCofactor(Point, this);
      return cofactor < Fn.ORDER ? this.multiplyUnsafe(cofactor) : wnaf.mulUnsafe(this, cofactor, normalize);
    }
    isSmallOrder() {
      if (cofactor === _1n4)
        return this.is0();
      return this.clearCofactor().is0();
    }
    toBytes(isCompressed = true) {
      abool2(isCompressed, "isCompressed");
      this.assertValidity();
      return encodePoint(Point, this, isCompressed);
    }
    toHex(isCompressed = true) {
      return bytesToHex2(this.toBytes(isCompressed));
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
  }
  const normalize = /* @__PURE__ */ __name((points) => normalizeZ(Point, points), "normalize");
  const wnaf = new ScalarMultiplier(Point, randomBytes4);
  if (wnaf.bits >= 6)
    Point.BASE.precompute(6);
  Object.freeze(Point.prototype);
  Object.freeze(Point);
  return Point;
}
__name(weierstrass, "weierstrass");
function pprefix(hasEvenY) {
  return Uint8Array.of(hasEvenY ? 2 : 3);
}
__name(pprefix, "pprefix");
function getWLengths(Fp, Fn) {
  return {
    secretKey: Fn.BYTES,
    publicKey: 1 + Fp.BYTES,
    publicKeyUncompressed: 1 + 2 * Fp.BYTES,
    publicKeyHasPrefix: true,
    // Raw compact `(r || s)` signature width; DER and recovered signatures use
    // different lengths outside this helper.
    signature: 2 * Fn.BYTES
  };
}
__name(getWLengths, "getWLengths");
function ecdh(Point, ecdhOpts = {}) {
  validatePointCons(Point);
  validateObject(ecdhOpts, {}, { randomBytes: "function" });
  const { Fn } = Point;
  const randomBytes_ = _getOwnOption(ecdhOpts, "randomBytes") ?? randomBytes3;
  const lengths = Object.assign(getWLengths(Point.Fp, Fn), {
    seed: Math.max(getMinHashLength(Fn.ORDER), 16)
  });
  function isValidSecretKey(secretKey) {
    try {
      const num = Fn.fromBytes(secretKey);
      return Fn.isValidNot0(num);
    } catch (error) {
      return false;
    }
  }
  __name(isValidSecretKey, "isValidSecretKey");
  function isValidPublicKey(publicKey, isCompressed) {
    const { publicKey: comp, publicKeyUncompressed } = lengths;
    if (isCompressed !== void 0)
      abool2(isCompressed, "isCompressed");
    try {
      const l3 = publicKey.length;
      if (isCompressed === true && l3 !== comp)
        return false;
      if (isCompressed === false && l3 !== publicKeyUncompressed)
        return false;
      return !Point.fromBytes(publicKey).is0();
    } catch (error) {
      return false;
    }
  }
  __name(isValidPublicKey, "isValidPublicKey");
  function randomSecretKey(seed) {
    seed = seed === void 0 ? randomBytes_(lengths.seed) : seed;
    return mapHashToField(abytes2(seed, lengths.seed, "seed"), Fn.ORDER);
  }
  __name(randomSecretKey, "randomSecretKey");
  function getPublicKey(secretKey, isCompressed = true) {
    return Point.BASE.multiply(Fn.fromBytes(secretKey)).toBytes(isCompressed);
  }
  __name(getPublicKey, "getPublicKey");
  function isProbPub(item2) {
    const { secretKey, publicKey, publicKeyUncompressed } = lengths;
    const allowedLengths = Fn._lengths;
    if (!isBytes2(item2))
      return void 0;
    const l3 = abytes2(item2, void 0, "key").length;
    const isPub = l3 === publicKey || l3 === publicKeyUncompressed;
    const isSec = l3 === secretKey || !!allowedLengths?.includes(l3);
    if (isPub && isSec)
      return void 0;
    return isPub;
  }
  __name(isProbPub, "isProbPub");
  function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
    if (isProbPub(secretKeyA) === true)
      throw new Error("first arg must be private key");
    if (isProbPub(publicKeyB) === false)
      throw new Error("second arg must be public key");
    const s2 = Fn.fromBytes(secretKeyA);
    const b = Point.fromBytes(publicKeyB);
    if (b.is0())
      throw new Error("invalid public key: point at infinity");
    return b.multiply(s2).toBytes(isCompressed);
  }
  __name(getSharedSecret, "getSharedSecret");
  const utils = {
    isValidSecretKey,
    isValidPublicKey,
    randomSecretKey
  };
  const keygen = createKeygen(randomSecretKey, getPublicKey);
  Object.freeze(utils);
  Object.freeze(lengths);
  return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point, utils, lengths });
}
__name(ecdh, "ecdh");
function ecdsa(Point, hash, ecdsaOpts = {}) {
  validatePointCons(Point);
  const hash_ = hash;
  ahash(hash_);
  validateObject(ecdsaOpts, {}, {
    hmac: "function",
    lowS: "boolean",
    randomBytes: "function",
    bits2int: "function",
    bits2int_modN: "function"
  });
  const opts = /* @__PURE__ */ Object.create(null);
  for (const k of ["hmac", "lowS", "randomBytes", "bits2int", "bits2int_modN"]) {
    const v = _getOwnOption(ecdsaOpts, k);
    if (v !== void 0)
      opts[k] = v;
  }
  const randomBytes4 = opts.randomBytes === void 0 ? randomBytes3 : opts.randomBytes;
  const hmac2 = opts.hmac === void 0 ? (key, msg) => hmac(hash_, key, msg) : opts.hmac;
  const { Fp, Fn } = Point;
  const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn;
  const blindLength = getMinHashLength(CURVE_ORDER);
  const csprng = probeRandomBytes(randomBytes4, blindLength);
  const { keygen, getPublicKey, getSharedSecret, utils, lengths } = ecdh(Point, opts);
  const defaultSigOpts = {
    prehash: true,
    lowS: typeof opts.lowS === "boolean" ? opts.lowS : true,
    format: "compact",
    extraEntropy: false
  };
  const hasLargeRecoveryLifts = CURVE_ORDER * _2n2 + _1n4 < Fp.ORDER;
  function isBiggerThanHalfOrder(number) {
    const HALF = CURVE_ORDER >> _1n4;
    return number > HALF;
  }
  __name(isBiggerThanHalfOrder, "isBiggerThanHalfOrder");
  function validateRS(title, num) {
    if (!Fn.isValidNot0(num))
      throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
    return num;
  }
  __name(validateRS, "validateRS");
  function assertFieldSignIsSupported() {
    if (!Fp.isOdd)
      throw new Error("Field doesn't support isOdd");
  }
  __name(assertFieldSignIsSupported, "assertFieldSignIsSupported");
  function getRecoveryBit(x2, y2, r) {
    assertFieldSignIsSupported();
    return (x2 === r ? 0 : 2) | Number(Fp.isOdd(y2));
  }
  __name(getRecoveryBit, "getRecoveryBit");
  function assertRecoverableCurve() {
    if (hasLargeRecoveryLifts)
      throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
  }
  __name(assertRecoverableCurve, "assertRecoverableCurve");
  function validateSigLength(bytes2, format) {
    validateSigFormat(format);
    const size = lengths.signature;
    const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
    return abytes2(bytes2, sizer);
  }
  __name(validateSigLength, "validateSigLength");
  class Signature {
    static {
      __name(this, "Signature");
    }
    r;
    s;
    recovery;
    constructor(r, s2, recovery) {
      this.r = validateRS("r", r);
      this.s = validateRS("s", s2);
      if (recovery != null) {
        assertRecoverableCurve();
        if (![0, 1, 2, 3].includes(recovery))
          throw new Error("invalid recovery id");
        this.recovery = recovery;
      }
      Object.freeze(this);
    }
    static fromBytes(bytes2, format = defaultSigOpts.format) {
      validateSigLength(bytes2, format);
      let recid;
      if (format === "der") {
        if (bytes2.length > 2 * Fn.BYTES + 16)
          throw new DER.Err("invalid signature: DER signature too long");
        const { r: r2, s: s3 } = DER.toSig(abytes2(bytes2), Fn.BYTES + 1);
        return new Signature(r2, s3);
      }
      if (format === "recovered") {
        recid = bytes2[0];
        format = "compact";
        bytes2 = bytes2.subarray(1);
      }
      const L = lengths.signature / 2;
      const r = bytes2.subarray(0, L);
      const s2 = bytes2.subarray(L, L * 2);
      return new Signature(Fn.fromBytes(r), Fn.fromBytes(s2), recid);
    }
    static fromHex(hex, format) {
      return this.fromBytes(hexToBytes2(hex), format);
    }
    assertRecovery() {
      const { recovery } = this;
      if (recovery == null)
        throw new Error("invalid recovery id: must be present");
      return recovery;
    }
    addRecoveryBit(recovery) {
      return new Signature(this.r, this.s, recovery);
    }
    // Unlike the top-level helper below, this method expects a digest that has
    // already been hashed to the curve's message representative.
    recoverPublicKey(messageHash) {
      const { r, s: s2 } = this;
      const recovery = this.assertRecovery();
      const radj = recovery === 2 || recovery === 3 ? r + CURVE_ORDER : r;
      if (!Fp.isValid(radj))
        throw new Error("invalid recovery id: sig.r+curve.n != R.x");
      const x2 = Fp.toBytes(radj);
      const R = Point.fromBytes(concatBytes2(pprefix((recovery & 1) === 0), x2));
      const ir = Fn.inv(radj);
      const h2 = bits2int_modN(abytes2(messageHash, void 0, "msgHash"));
      const u1 = Fn.create(-h2 * ir);
      const u2 = Fn.create(s2 * ir);
      const Q2 = Point.BASE.mulAddUnsafe(u1, R, u2);
      if (Q2.is0())
        throw new Error("invalid recovery: point at infinify");
      Q2.assertValidity();
      return Q2;
    }
    // Signatures should be low-s, to prevent malleability.
    hasHighS() {
      return isBiggerThanHalfOrder(this.s);
    }
    toBytes(format = defaultSigOpts.format) {
      validateSigFormat(format);
      if (format === "der")
        return hexToBytes2(DER.hexFromSig(this));
      const { r, s: s2 } = this;
      const rb = Fn.toBytes(r);
      const sb = Fn.toBytes(s2);
      if (format === "recovered") {
        assertRecoverableCurve();
        return concatBytes2(Uint8Array.of(this.assertRecovery()), rb, sb);
      }
      return concatBytes2(rb, sb);
    }
    toHex(format) {
      return bytesToHex2(this.toBytes(format));
    }
  }
  Object.freeze(Signature.prototype);
  Object.freeze(Signature);
  const bits2int = opts.bits2int === void 0 ? /* @__PURE__ */ __name(function bits2int_def(bytes2) {
    if (bytes2.length > 8192)
      throw new Error("input is too large");
    const num = bytesToNumberBE(bytes2);
    const delta = bytes2.length * 8 - fnBits;
    return delta > 0 ? num >> BigInt(delta) : num;
  }, "bits2int_def") : opts.bits2int;
  const bits2int_modN = opts.bits2int_modN === void 0 ? /* @__PURE__ */ __name(function bits2int_modN_def(bytes2) {
    return Fn.create(bits2int(bytes2));
  }, "bits2int_modN_def") : opts.bits2int_modN;
  const ORDER_MASK = bitMask(fnBits);
  function int2octets(num) {
    aInRange("num < 2^" + fnBits, num, _0n5, ORDER_MASK);
    return Fn.toBytes(num);
  }
  __name(int2octets, "int2octets");
  function validateMsgAndHash(message, prehash) {
    abytes2(message, void 0, "message");
    return prehash ? abytes2(hash_(message), void 0, "prehashed message") : message;
  }
  __name(validateMsgAndHash, "validateMsgAndHash");
  function prepSig(message, secretKey, opts2) {
    const { lowS, prehash, extraEntropy, format } = validateSigOpts(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    const h1int = bits2int_modN(message);
    const d = Fn.fromBytes(secretKey);
    if (!Fn.isValidNot0(d))
      throw new Error("invalid private key");
    const seedArgs = [int2octets(d), int2octets(h1int)];
    if (extraEntropy !== false) {
      const e = extraEntropy === true ? randomBytes4(lengths.secretKey) : extraEntropy;
      seedArgs.push(abytes2(e, void 0, "extraEntropy"));
    }
    const seed = concatBytes2(...seedArgs);
    const m = h1int;
    function k2sig(kBytes) {
      const k = bits2int(kBytes);
      if (!Fn.isValidNot0(k))
        return;
      const q = Point.BASE.multiply(k).toAffine();
      const r = Fn.create(q.x);
      if (r === _0n5)
        return;
      let s2;
      if (csprng !== void 0) {
        const b = bytesToNumberBE(mapHashToField(csprng(blindLength), CURVE_ORDER));
        const ibk = Fn.inv(Fn.mul(b, k));
        const bm = Fn.mul(b, m);
        const bd = Fn.mul(b, d);
        s2 = Fn.create(ibk * Fn.create(bm + bd * r));
      } else {
        const ik = invertCt(k, CURVE_ORDER);
        s2 = Fn.create(ik * Fn.create(m + r * d));
      }
      if (s2 === _0n5)
        return;
      let recovery = getRecoveryBit(q.x, q.y, r);
      let normS = s2;
      if (lowS && isBiggerThanHalfOrder(s2)) {
        normS = Fn.neg(s2);
        recovery ^= 1;
      }
      return new Signature(r, normS, hasLargeRecoveryLifts ? void 0 : recovery);
    }
    __name(k2sig, "k2sig");
    return { seed, k2sig, format };
  }
  __name(prepSig, "prepSig");
  function sign2(message, secretKey, opts2 = {}) {
    const { seed, k2sig, format } = prepSig(message, secretKey, opts2);
    const drbg = createHmacDrbg(hash_.outputLen, Fn.BYTES, hmac2);
    const sig = drbg(seed, k2sig);
    return sig.toBytes(format);
  }
  __name(sign2, "sign");
  let publicKeyLengths;
  function getPublicKeyLengths() {
    if (publicKeyLengths !== void 0)
      return publicKeyLengths;
    const res = [];
    const encodings = [
      [Point.BASE, true],
      [Point.BASE, false],
      [Point.ZERO, true]
    ];
    for (const [p, isCompressed] of encodings) {
      try {
        const len = p.toBytes(isCompressed).length;
        if (!res.includes(len))
          res.push(len);
      } catch {
      }
    }
    return publicKeyLengths = res;
  }
  __name(getPublicKeyLengths, "getPublicKeyLengths");
  function verify(signature, message, publicKey, opts2 = {}) {
    const { lowS, prehash, format } = validateSigOpts(opts2, defaultSigOpts);
    publicKey = abytes2(publicKey, void 0, "publicKey");
    const pubLens = getPublicKeyLengths();
    if (!pubLens.includes(publicKey.length))
      throw new RangeError(`"publicKey" expected Uint8Array of length ${pubLens.join(" or ")}, got length=${publicKey.length}`);
    message = validateMsgAndHash(message, prehash);
    if (!isBytes2(signature)) {
      const end = signature instanceof Signature ? ", use sig.toBytes()" : "";
      throw new TypeError("verify expects Uint8Array signature" + end);
    }
    validateSigLength(signature, format);
    try {
      const sig = Signature.fromBytes(signature, format);
      const P2 = Point.fromBytes(publicKey);
      if (P2.is0())
        return false;
      if (lowS && sig.hasHighS())
        return false;
      const { r, s: s2 } = sig;
      const h2 = bits2int_modN(message);
      const is = Fn.inv(s2);
      const u1 = Fn.create(h2 * is);
      const u2 = Fn.create(r * is);
      const R = Point.BASE.mulAddUnsafe(u1, P2, u2);
      if (R.is0())
        return false;
      const q = R.toAffine();
      const v = Fn.create(q.x);
      if (v !== r)
        return false;
      if (format === "recovered" && sig.recovery !== getRecoveryBit(q.x, q.y, r))
        return false;
      return true;
    } catch (e) {
      return false;
    }
  }
  __name(verify, "verify");
  function recoverPublicKey(signature, message, opts2 = {}) {
    const { prehash } = validateSigOpts(opts2, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
  }
  __name(recoverPublicKey, "recoverPublicKey");
  return Object.freeze({
    keygen,
    getPublicKey,
    getSharedSecret,
    utils,
    lengths,
    Point,
    sign: sign2,
    verify,
    recoverPublicKey,
    Signature,
    hash: hash_
  });
}
__name(ecdsa, "ecdsa");

// node_modules/@noble/curves/nist.js
var p256_CURVE = /* @__PURE__ */ (() => ({
  p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
  n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
  h: BigInt(1),
  a: BigInt("0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc"),
  b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
  Gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
  Gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5")
}))();
var p256_Point = /* @__PURE__ */ weierstrass(p256_CURVE);
var p256 = /* @__PURE__ */ ecdsa(p256_Point, sha256);

// src/relay-token.ts
var RELAY_JWT_AUDIENCE = "orca-relay";
var RELAY_TOKEN_TTL_MS = 15 * 6e4;
var HOST_ID = /^[A-Za-z0-9_-]{16}$/;
var HOST_PUBLIC_KEY_B64 = /^(?:[A-Za-z0-9+/]{4}){10}[A-Za-z0-9+/]{3}=$/;
var keys = /* @__PURE__ */ new Map();
function relaySigningKey(codeSecret) {
  const cached2 = keys.get(codeSecret);
  if (cached2) return cached2;
  const seed = Buffer.from(hkdfSync("sha256", codeSecret, "octotek-relay", "octotek-relay-jwt-v1", 48));
  const privateKey = p256.utils.randomSecretKey(seed);
  const point = p256.getPublicKey(privateKey, false);
  const x2 = base64Url(Buffer.from(point.slice(1, 33)));
  const y2 = base64Url(Buffer.from(point.slice(33, 65)));
  const kid = base64Url(createHash2("sha256").update(`${x2}.${y2}`).digest()).slice(0, 16);
  const key = { privateKey, jwk: { kty: "EC", crv: "P-256", x: x2, y: y2, kid, alg: "ES256", use: "sig" } };
  keys.set(codeSecret, key);
  return key;
}
__name(relaySigningKey, "relaySigningKey");
function relayJwks(codeSecret) {
  return { keys: [relaySigningKey(codeSecret).jwk] };
}
__name(relayJwks, "relayJwks");
function relayHostIdFor(hostPublicKeyB64) {
  if (!HOST_PUBLIC_KEY_B64.test(hostPublicKeyB64)) return null;
  return base64Url(createHash2("sha256").update(Buffer.from(hostPublicKeyB64, "base64")).digest()).slice(0, 16);
}
__name(relayHostIdFor, "relayHostIdFor");
function isRelayHostId(value) {
  return HOST_ID.test(value);
}
__name(isRelayHostId, "isRelayHostId");
function mintRelayToken(input) {
  const key = relaySigningKey(input.codeSecret);
  const expiresAt = input.now + RELAY_TOKEN_TTL_MS;
  const header = { alg: "ES256", typ: "JWT", kid: key.jwk.kid };
  const payload = {
    iss: input.issuer,
    aud: RELAY_JWT_AUDIENCE,
    sub: input.userId,
    // One personal workspace per person: profile and organization are the user id (see cloudSummary).
    prof: input.userId,
    org: input.userId,
    relayHostId: input.relayHostId,
    purpose: "host-control",
    iat: Math.floor(input.now / 1e3),
    exp: Math.floor(expiresAt / 1e3)
  };
  const encode = /* @__PURE__ */ __name((value) => base64Url(Buffer.from(JSON.stringify(value))), "encode");
  const signingInput = `${encode(header)}.${encode(payload)}`;
  const digest = createHash2("sha256").update(signingInput).digest();
  const signature = p256.sign(digest, key.privateKey, { prehash: false, format: "compact" });
  return { relayToken: `${signingInput}.${base64Url(Buffer.from(signature))}`, expiresAt };
}
__name(mintRelayToken, "mintRelayToken");

// src/connector-token.ts
import { createHash as createHash3 } from "node:crypto";
var CONNECTOR_JWT_AUDIENCE = "orca-connector";
var CONNECTOR_WAKE_JWT_AUDIENCE = "orca-connector-wake";
var CONNECTOR_TOKEN_TTL_MS = 5 * 6e4;
var CONNECTOR_WAKE_TOKEN_TTL_MS = 30 * 6e4;
var MACHINE_ID = /^[A-Za-z0-9_-]{16,64}$/;
function isConnectorMachineId(value) {
  return MACHINE_ID.test(value);
}
__name(isConnectorMachineId, "isConnectorMachineId");
function sign(codeSecret, payload) {
  const key = relaySigningKey(codeSecret);
  const encode = /* @__PURE__ */ __name((value) => base64Url(Buffer.from(JSON.stringify(value))), "encode");
  const input = `${encode({ alg: "ES256", typ: "JWT", kid: key.jwk.kid })}.${encode(payload)}`;
  const digest = createHash3("sha256").update(input).digest();
  const signature = p256.sign(digest, key.privateKey, { prehash: false, format: "compact" });
  return `${input}.${base64Url(Buffer.from(signature))}`;
}
__name(sign, "sign");
function mintConnectorToken(input) {
  const iat = Math.floor(input.now / 1e3);
  const expiresAt = input.now + CONNECTOR_TOKEN_TTL_MS;
  const wakeExpiresAt = input.now + CONNECTOR_WAKE_TOKEN_TTL_MS;
  const common = { iss: input.issuer, sub: input.userId, mid: input.machineId, iat };
  return {
    connectorToken: sign(input.codeSecret, {
      ...common,
      aud: CONNECTOR_JWT_AUDIENCE,
      exp: Math.floor(expiresAt / 1e3)
    }),
    expiresAt,
    wakeToken: {
      token: sign(input.codeSecret, {
        ...common,
        aud: CONNECTOR_WAKE_JWT_AUDIENCE,
        purpose: "connector-wake",
        exp: Math.floor(wakeExpiresAt / 1e3)
      }),
      expiresAt: wakeExpiresAt
    }
  };
}
__name(mintConnectorToken, "mintConnectorToken");

// src/pages.ts
import { createHash as createHash4 } from "node:crypto";
function escapeHtml2(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
__name(escapeHtml2, "escapeHtml");
var STYLE = `
:root { color-scheme: dark light; --pink: #F24E6E; --pink-deep: #D93A5B; --soft: #F7B6C8; --ivory: #F6EDE6;
  --ink: #2A2530; --bg: #141117; --card: #201C25; --line: rgba(246, 237, 230, 0.10); --muted: rgba(246, 237, 230, 0.62);
  --field: rgba(246, 237, 230, 0.04); --text: #F6EDE6; }
@media (prefers-color-scheme: light) {
  :root { --bg: #F6EDE6; --card: #FFFFFF; --line: rgba(42, 37, 48, 0.10); --muted: rgba(42, 37, 48, 0.62);
    --field: rgba(42, 37, 48, 0.03); --text: #2A2530; }
}
* { box-sizing: border-box; }
html { background: var(--bg); }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 28px; padding: 40px 16px; color: var(--text);
  background: radial-gradient(900px 520px at 50% -10%, rgba(242, 78, 110, 0.22), transparent 70%),
    radial-gradient(600px 400px at 100% 110%, rgba(247, 182, 200, 0.10), transparent 70%), var(--bg);
  font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased; }
.brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
.mark { width: 48px; height: 48px; border-radius: 13px; background: #1B171F; display: grid; place-items: center;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06), 0 10px 30px rgba(242, 78, 110, 0.25); }
.mark svg { width: 26px; height: 33px; }
.wordmark { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.wordmark span { color: var(--pink); }
.card { width: min(420px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 20px;
  padding: 36px 32px 28px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35); }
@media (prefers-color-scheme: light) { .card { box-shadow: 0 24px 60px rgba(42, 37, 48, 0.12); } }
.icon { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; margin-bottom: 18px;
  background: rgba(242, 78, 110, 0.12); color: var(--pink); }
.icon svg { width: 22px; height: 22px; }
h1 { font-size: 24px; line-height: 1.25; letter-spacing: -0.02em; margin: 0 0 8px; }
p { margin: 0 0 24px; color: var(--muted); }
p strong { color: inherit; }
label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
input { width: 100%; height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line);
  font: inherit; background: var(--field); color: inherit; transition: border-color 0.15s, box-shadow 0.15s; }
input::placeholder { color: var(--muted); opacity: 0.7; }
input:focus { outline: none; border-color: var(--pink); box-shadow: 0 0 0 4px rgba(242, 78, 110, 0.18); }
button, .button { display: block; width: 100%; height: 46px; margin-top: 16px; border: 0; border-radius: 12px;
  font: inherit; font-weight: 600; cursor: pointer; text-align: center; text-decoration: none; line-height: 46px;
  transition: background 0.15s, transform 0.05s; }
button:active, .button:active { transform: translateY(1px); }
.primary { background: var(--pink); color: #fff; box-shadow: 0 8px 20px rgba(242, 78, 110, 0.30); }
.primary:hover { background: var(--pink-deep); }
.secondary { background: transparent; color: inherit; border: 1px solid var(--line); margin-top: 10px; }
.secondary:hover { background: var(--field); }
.provider { display: flex; align-items: center; justify-content: center; gap: 12px; line-height: 1;
  font-weight: 500; letter-spacing: 0.01em; }
.provider svg { flex: none; width: 20px; height: 20px; }
.provider.google { background: #131314; color: #E3E3E3; border-color: #8E918F; }
.provider.google:hover { background: #1f1f20; }
.provider.github { background: #F6EDE6; color: #1F2328; border-color: transparent; }
.provider.github:hover { background: #ffffff; }
@media (prefers-color-scheme: light) {
  .provider.google { background: #FFFFFF; color: #1F1F1F; border-color: #747775; }
  .provider.google:hover { background: #F8F8F8; }
  .provider.github { background: #1F2328; color: #FFFFFF; }
  .provider.github:hover { background: #32383F; }
}
.divider { display: flex; align-items: center; gap: 12px; margin: 22px 0 6px; font-size: 12px; color: var(--muted); }
.divider::before, .divider::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.error { background: rgba(242, 78, 110, 0.12); color: var(--soft); border: 1px solid rgba(242, 78, 110, 0.35);
  padding: 10px 12px; border-radius: 12px; margin-bottom: 18px; font-size: 14px; }
@media (prefers-color-scheme: light) { .error { color: #8a1f30; } }
.steps { list-style: none; padding: 0; margin: 0 0 24px; display: grid; gap: 10px; }
.steps li { display: flex; gap: 12px; align-items: flex-start; color: var(--muted); }
.steps b { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 12px;
  background: rgba(242, 78, 110, 0.14); color: var(--pink); }
.digits { display: none; gap: 10px; justify-content: space-between; }
.js .digits { display: flex; }
.js .code-fallback { display: none; }
.digit { width: 100%; max-width: 52px; height: 60px; padding: 0; text-align: center; font-size: 26px; font-weight: 700;
  font-variant-numeric: tabular-nums; caret-color: var(--pink); }
.digit.filled { border-color: rgba(242, 78, 110, 0.55); }
.code-fallback { text-align: center; letter-spacing: 8px; font-size: 22px; font-weight: 700; }
.hint { margin: 20px 0 0; font-size: 13px; text-align: center; }
.cancel { display: block; margin-top: 20px; text-align: center; font-size: 13px; color: var(--muted); text-decoration: none; }
.cancel:hover { color: inherit; }
footer { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 6px; }
footer svg { width: 12px; height: 12px; }
`;
var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
var MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
var SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>';
function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${escapeHtml2(title)}</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 600"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg>`)}">
<style>${STYLE}</style></head>
<body>
<div class="brand"><div class="mark"><svg viewBox="0 0 470 600" aria-hidden="true"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg></div>
<div class="wordmark">Octo<span>TEK</span></div></div>
<main class="card">${body}</main>
<footer>${LOCK}Secure sign-in for the OctoTEK desktop app</footer>
</body></html>`;
}
__name(page, "page");
var PROVIDER_LABELS = {
  github: "Continue with GitHub",
  google: "Continue with Google"
};
var PROVIDER_ICONS = {
  google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>'
};
function emailPage(args) {
  const id = escapeHtml2(args.requestId);
  const providers2 = args.providers.length ? `<div class="divider">or</div>${args.providers.map(
    (provider) => `<a class="button secondary provider ${provider}" href="/v1/desktop/auth/oauth?request=${id}&amp;provider=${provider}">${PROVIDER_ICONS[provider]}<span>${PROVIDER_LABELS[provider]}</span></a>`
  ).join("")}` : "";
  return page(
    "Sign in to OctoTEK",
    `<div class="icon">${SPARK}</div>
<h1>Sign in to OctoTEK</h1>
<p>Your theme, layout and preferences follow you to every computer you sign in on.</p>
${args.error ? `<div class="error">${escapeHtml2(args.error)}</div>` : ""}
<form method="post" action="/v1/desktop/auth/email">
<input type="hidden" name="request" value="${id}">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" placeholder="you@company.com" required autofocus>
<button class="primary" type="submit">Email me a sign-in link</button>
</form>
${providers2}
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>`
  );
}
__name(emailPage, "emailPage");
var CODE_LENGTH = 6;
var CODE_SCRIPT = `(() => {
  const form = document.getElementById('code-form');
  const boxes = [...form.querySelectorAll('.digit')];
  const hidden = form.querySelector('input[name=code]');
  const sync = () => {
    hidden.value = boxes.map((b) => b.value).join('');
    boxes.forEach((b) => b.classList.toggle('filled', b.value !== ''));
    if (hidden.value.length === boxes.length && !form.dataset.sent) form.requestSubmit();
  };
  const fill = (start, digits) => {
    let i = start;
    for (const d of digits) { if (i >= boxes.length) break; boxes[i++].value = d; }
    boxes[Math.min(i, boxes.length - 1)].focus();
    sync();
  };
  boxes.forEach((box, i) => {
    box.addEventListener('input', () => {
      const digits = box.value.replace(/\\D/g, '');
      box.value = '';
      if (digits.length > 1) { fill(digits.length >= boxes.length ? 0 : i, digits); return; }
      box.value = digits;
      if (digits && i < boxes.length - 1) boxes[i + 1].focus();
      sync();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && i > 0) { boxes[i - 1].value = ''; boxes[i - 1].focus(); sync(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' && i > 0) { boxes[i - 1].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowRight' && i < boxes.length - 1) { boxes[i + 1].focus(); e.preventDefault(); }
    });
    box.addEventListener('focus', () => box.select());
    box.addEventListener('paste', (e) => {
      const digits = (e.clipboardData || window.clipboardData).getData('text').replace(/\\D/g, '');
      if (!digits) return;
      e.preventDefault();
      fill(digits.length >= boxes.length ? 0 : i, digits);
    });
  });
  // Send once: a second post (Enter or a click while the first is in flight) would find the
  // sign-in already used and show the expired page over the successful one.
  form.addEventListener('submit', (e) => {
    if (form.dataset.sent) { e.preventDefault(); return; }
    hidden.value = boxes.map((b) => b.value).join('');
    form.dataset.sent = '1';
    const button = form.querySelector('button');
    button.textContent = 'Signing in...';
    button.setAttribute('aria-disabled', 'true');
  });
  form.classList.add('js');
  boxes[0].focus();
})();`;
var CODE_SCRIPT_HASH = `sha256-${createHash4("sha256").update(CODE_SCRIPT).digest("base64")}`;
function codePage(args) {
  const id = escapeHtml2(args.requestId);
  const boxes = Array.from(
    { length: CODE_LENGTH },
    (_, i) => `<input class="digit" type="text" inputmode="numeric" maxlength="${CODE_LENGTH}" aria-label="Digit ${i + 1} of ${CODE_LENGTH}"${i === 0 ? ' autocomplete="one-time-code"' : ' autocomplete="off"'}>`
  ).join("");
  return page(
    "Enter your code",
    `<div class="icon">${MAIL}</div>
<h1>Check your email</h1>
<p>We sent a ${CODE_LENGTH}-digit code to <strong>${escapeHtml2(args.email)}</strong>. Enter it below.</p>
${args.error ? `<div class="error">${escapeHtml2(args.error)}</div>` : ""}
<form id="code-form" method="post" action="/v1/desktop/auth/verify">
<input type="hidden" name="request" value="${id}">
<input type="hidden" name="email" value="${escapeHtml2(args.email)}">
<div class="digits" role="group" aria-label="Sign-in code">${boxes}</div>
<input class="code-fallback" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" aria-label="Sign-in code" placeholder="${"0".repeat(CODE_LENGTH)}">
<button class="primary" type="submit">Sign in</button>
</form>
<p class="hint">Or open the email on this computer and click <strong>Sign in to OctoTEK</strong>.</p>
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>
<script>${CODE_SCRIPT}<\/script>`
  );
}
__name(codePage, "codePage");
function messagePage(title, message) {
  return page(title, `<h1>${escapeHtml2(title)}</h1><p>${escapeHtml2(message)}</p>`);
}
__name(messagePage, "messagePage");

// src/admin-pages.ts
var ADMIN_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
var STYLE2 = `
:root { color-scheme: dark light; --pink: #F24E6E; --pink-deep: #D93A5B; --soft: #F7B6C8;
  --bg: #141117; --card: #201C25; --line: rgba(246, 237, 230, 0.10); --muted: rgba(246, 237, 230, 0.62);
  --field: rgba(246, 237, 230, 0.04); --text: #F6EDE6; --ok: #5FD39A; }
@media (prefers-color-scheme: light) {
  :root { --bg: #F6EDE6; --card: #FFFFFF; --line: rgba(42, 37, 48, 0.10); --muted: rgba(42, 37, 48, 0.62);
    --field: rgba(42, 37, 48, 0.03); --text: #2A2530; --ok: #1E8E57; }
}
* { box-sizing: border-box; }
html { background: var(--bg); }
body { margin: 0; min-height: 100vh; color: var(--text); background: var(--bg);
  font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
a { color: inherit; }
header { display: flex; align-items: center; gap: 24px; padding: 14px 28px; border-bottom: 1px solid var(--line);
  background: var(--card); position: sticky; top: 0; z-index: 1; }
.brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 17px; letter-spacing: -0.02em; text-decoration: none; }
.brand svg { width: 18px; height: 23px; }
.brand span { color: var(--pink); }
.badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: rgba(242, 78, 110, 0.14); color: var(--pink); }
nav { display: flex; gap: 4px; flex: 1; }
nav a { text-decoration: none; padding: 6px 12px; border-radius: 8px; color: var(--muted); font-weight: 500; }
nav a:hover { background: var(--field); color: var(--text); }
nav a.on { background: var(--field); color: var(--text); }
.who { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 13px; }
.who form { margin: 0; }
.link { background: none; border: 0; color: var(--muted); font: inherit; cursor: pointer; padding: 0; text-decoration: underline; }
main { max-width: 1180px; margin: 0 auto; padding: 28px; }
h1 { font-size: 22px; letter-spacing: -0.02em; margin: 0 0 4px; }
h2 { font-size: 15px; margin: 32px 0 12px; }
.sub { color: var(--muted); margin: 0 0 24px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
.stat { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; }
.stat b { display: block; font-size: 26px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.stat span { color: var(--muted); font-size: 12px; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.panel { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 6px 0; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px 16px; border-bottom: 1px solid var(--line); white-space: nowrap; }
th { font-size: 12px; font-weight: 600; color: var(--muted); }
tr:last-child td { border-bottom: 0; }
td.wrap { white-space: normal; }
tbody tr:hover { background: var(--field); }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.muted { color: var(--muted); }
.pill { display: inline-block; font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--line); margin-right: 4px; }
.pill.ok { color: var(--ok); border-color: currentColor; }
.pill.warn { color: var(--pink); border-color: currentColor; }
.bar { height: 6px; border-radius: 3px; background: var(--pink); opacity: 0.8; }
form.search { display: flex; gap: 8px; margin-bottom: 16px; }
input { height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line); font: inherit;
  background: var(--field); color: inherit; }
input:focus { outline: none; border-color: var(--pink); box-shadow: 0 0 0 3px rgba(242, 78, 110, 0.18); }
form.search input { flex: 1; max-width: 420px; }
button.primary { height: 38px; padding: 0 16px; border: 0; border-radius: 10px; background: var(--pink); color: #fff;
  font: inherit; font-weight: 600; cursor: pointer; }
button.primary:hover { background: var(--pink-deep); }
.pager { display: flex; gap: 12px; align-items: center; margin-top: 14px; color: var(--muted); }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 8px 24px; margin: 0; padding: 16px 18px; }
dt { color: var(--muted); }
dd { margin: 0; }
.empty { padding: 16px; color: var(--muted); }
.note { color: var(--muted); font-size: 12px; margin-top: 8px; }
/* Sign-in pages */
.center { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; padding: 32px 16px; }
.card { width: min(420px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 32px; }
.card h1 { margin-bottom: 8px; }
.card p { color: var(--muted); margin: 0 0 20px; }
.card label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.card input { width: 100%; height: 46px; }
.card button.primary { width: 100%; height: 46px; margin-top: 16px; }
.code { text-align: center; letter-spacing: 8px; font-size: 22px; font-weight: 700; }
.error { background: rgba(242, 78, 110, 0.12); color: var(--soft); border: 1px solid rgba(242, 78, 110, 0.35);
  padding: 10px 12px; border-radius: 10px; margin-bottom: 16px; }
@media (prefers-color-scheme: light) { .error { color: #8a1f30; } }
.qr { display: block; width: 200px; height: 200px; margin: 0 auto 16px; background: #fff; border-radius: 12px; padding: 8px; }
.secret { font-family: ui-monospace, Menlo, monospace; font-size: 13px; word-break: break-all; background: var(--field);
  padding: 8px 10px; border-radius: 8px; margin-bottom: 8px; }
`;
var MARK = `<svg viewBox="0 0 470 600" aria-hidden="true"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg>`;
function doc(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow"><title>${escapeHtml2(title)} \xB7 OctoTEK Admin</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 600"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg>`)}">
<style>${STYLE2}</style></head><body>${body}</body></html>`;
}
__name(doc, "doc");
function brand() {
  return `<a class="brand" href="/">${MARK}<div>Octo<span>TEK</span></div><span class="badge">Admin</span></a>`;
}
__name(brand, "brand");
function card(title, inner) {
  return doc(title, `<div class="center">${brand()}<div class="card">${inner}</div></div>`);
}
__name(card, "card");
var errorBox = /* @__PURE__ */ __name((error) => error ? `<div class="error">${escapeHtml2(error)}</div>` : "", "errorBox");
function signInPage(error) {
  return card(
    "Sign in",
    `<h1>OctoTEK Admin</h1><p>For OctoTEK staff. Enter your work email and we will send you a code.</p>
${errorBox(error)}
<form method="post" action="/login">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required autofocus>
<button class="primary" type="submit">Email me a code</button>
</form>`
  );
}
__name(signInPage, "signInPage");
function emailCodePage(email, error) {
  return card(
    "Enter your code",
    `<h1>Check your email</h1><p>If <strong>${escapeHtml2(email)}</strong> is on the staff list, a code is on its way. Enter it below, or open the link in the email in this browser.</p>
${errorBox(error)}
<form method="post" action="/verify">
<label for="code">Code</label>
<input id="code" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required autofocus>
<button class="primary" type="submit">Continue</button>
</form>
<p class="note"><a href="/login">Use a different email</a></p>`
  );
}
__name(emailCodePage, "emailCodePage");
function svgDataUrl(value) {
  const comma = value.indexOf(",");
  if (comma < 0 || value.slice(0, comma).includes(";base64")) return value;
  return `data:image/svg+xml,${encodeURIComponent(value.slice(comma + 1))}`;
}
__name(svgDataUrl, "svgDataUrl");
function mfaEnrollPage(args) {
  const qr = args.qrCode.startsWith("data:image/svg+xml") ? `<img class="qr" alt="Two-step sign-in QR code" src="${escapeHtml2(svgDataUrl(args.qrCode))}">` : "";
  return card(
    "Set up two-step sign-in",
    `<h1>Set up two-step sign-in</h1><p>Admin access needs an authenticator app (1Password, Google Authenticator, Authy and similar). Scan this code, then enter the 6 digits it shows.</p>
${errorBox(args.error)}
${qr}
<div class="secret">${escapeHtml2(args.secret)}</div>
<p class="note">Can't scan? Type the key above into your app.</p>
<form method="post" action="/mfa">
<input type="hidden" name="factor" value="${escapeHtml2(args.factorId)}">
<label for="code">6-digit code</label>
<input id="code" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required autofocus>
<button class="primary" type="submit">Turn on and continue</button>
</form>`
  );
}
__name(mfaEnrollPage, "mfaEnrollPage");
function mfaChallengePage(factorId, error) {
  return card(
    "Two-step sign-in",
    `<h1>Two-step sign-in</h1><p>Enter the 6-digit code from your authenticator app.</p>
${errorBox(error)}
<form method="post" action="/mfa">
<input type="hidden" name="factor" value="${escapeHtml2(factorId)}">
<label for="code">6-digit code</label>
<input id="code" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required autofocus>
<button class="primary" type="submit">Continue</button>
</form>
<form method="post" action="/sign-out"><p class="note"><button class="link" type="submit">Sign out</button></p></form>`
  );
}
__name(mfaChallengePage, "mfaChallengePage");
function adminMessagePage(title, message) {
  return card(
    title,
    `<h1>${escapeHtml2(title)}</h1><p>${escapeHtml2(message)}</p><p class="note"><a href="/login">Back to sign in</a></p>`
  );
}
__name(adminMessagePage, "adminMessagePage");
function shell(section, staffEmail, title, body) {
  const link = /* @__PURE__ */ __name((id, href, label) => `<a href="${href}"${section === id ? ' class="on"' : ""}>${label}</a>`, "link");
  return doc(
    title,
    `<header>${brand()}<nav>${link("overview", "/", "Overview")}${link("users", "/users", "Users")}${link("staff", "/staff", "Staff")}${link("audit", "/audit", "Audit log")}</nav>
<div class="who">${escapeHtml2(staffEmail)}<form method="post" action="/sign-out"><button class="link" type="submit">Sign out</button></form></div></header>
<main>${body}</main>`
  );
}
__name(shell, "shell");
var s = /* @__PURE__ */ __name((v) => typeof v === "string" ? v : v == null ? "" : String(v), "s");
var n = /* @__PURE__ */ __name((v) => typeof v === "number" ? v : Number(v) || 0, "n");
var list = /* @__PURE__ */ __name((v) => Array.isArray(v) ? v : [], "list");
function when(value, now) {
  const t = typeof value === "string" ? Date.parse(value) : NaN;
  if (!Number.isFinite(t)) return '<span class="muted">Never</span>';
  const diff = now - t;
  const abs = Math.abs(diff);
  const ago = /* @__PURE__ */ __name((count, unit) => `${count} ${unit}${count === 1 ? "" : "s"} ${diff >= 0 ? "ago" : "from now"}`, "ago");
  const text = abs < 6e4 ? "Just now" : abs < 36e5 ? ago(Math.round(abs / 6e4), "minute") : abs < 864e5 ? ago(Math.round(abs / 36e5), "hour") : abs < 60 * 864e5 ? ago(Math.round(abs / 864e5), "day") : new Date(t).toISOString().slice(0, 10);
  return `<span title="${escapeHtml2(new Date(t).toISOString().replace("T", " ").slice(0, 16))} UTC">${text}</span>`;
}
__name(when, "when");
var PROVIDER_NAMES = {
  email: "Email",
  github: "GitHub",
  google: "Google"
};
var providers = /* @__PURE__ */ __name((v) => list(v).map((p) => `<span class="pill">${escapeHtml2(PROVIDER_NAMES[s(p)] ?? s(p))}</span>`).join("") || '<span class="muted">None</span>', "providers");
var OS_NAMES = { darwin: "macOS", win32: "Windows", linux: "Linux" };
function osName(value) {
  const raw = s(value);
  if (!raw) return "Unknown";
  const [platform, arch] = raw.split("-");
  return `${OS_NAMES[platform] ?? platform}${arch ? ` (${arch})` : ""}`;
}
__name(osName, "osName");
function bytes(value) {
  const b = n(value);
  return b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`;
}
__name(bytes, "bytes");
function breakdown(title, rows, format = (x2) => x2) {
  const max = Math.max(1, ...rows.map((r) => n(r.count)));
  const body = rows.length ? `<table><tbody>${rows.map(
    (r) => `<tr><td>${escapeHtml2(format(s(r.name)))}</td><td style="width:45%"><div class="bar" style="width:${Math.max(4, Math.round(n(r.count) / max * 100))}%"></div></td><td class="num">${n(r.count)}</td></tr>`
  ).join("")}</tbody></table>` : '<div class="empty">No data yet.</div>';
  return `<div><h2>${escapeHtml2(title)}</h2><div class="panel">${body}</div></div>`;
}
__name(breakdown, "breakdown");
function overviewPage(staffEmail, o) {
  const stat = /* @__PURE__ */ __name((value, label) => `<div class="stat"><b>${n(value)}</b><span>${escapeHtml2(label)}</span></div>`, "stat");
  const methodName = /* @__PURE__ */ __name((x2) => PROVIDER_NAMES[x2] ?? x2, "methodName");
  return shell(
    "overview",
    staffEmail,
    "Overview",
    `<h1>Overview</h1><p class="sub">Everyone signed in to OctoTEK. Versions and systems cover computers seen in the last 30 days.</p>
<div class="grid">${stat(o.users, "Users")}${stat(o.new_7d, "New this week")}${stat(o.new_30d, "New in 30 days")}${stat(o.active_7d, "Active this week")}${stat(o.devices, "Computers")}${stat(o.sync_users, "Using settings sync")}${stat(o.relay_users, "Used the phone relay")}${stat(o.connector_users, "Used the GitHub connector")}${stat(o.share_links, "Live share links")}</div>
<div class="cols">${breakdown("App versions", list(o.versions))}${breakdown("Operating systems", list(o.systems), osName)}${breakdown("Sign-in methods", list(o.sign_in_methods), methodName)}</div>`
  );
}
__name(overviewPage, "overviewPage");
function usersPage(args) {
  const { search, page: page3, pageSize, total, users, now } = args;
  const q = search ? `&q=${encodeURIComponent(search)}` : "";
  const rows = users.map(
    (u) => `<tr><td><a href="/users/${encodeURIComponent(s(u.id))}"><strong>${escapeHtml2(s(u.email) || "(no email)")}</strong></a>${u.banned_until ? ' <span class="pill warn">Suspended</span>' : ""}<div class="muted">${escapeHtml2(s(u.name))}</div></td>
<td>${providers(u.providers)}</td><td>${when(u.created_at, now)}</td><td>${when(u.last_sign_in_at, now)}</td><td>${when(u.last_seen_at, now)}</td>
<td class="num">${n(u.devices)}</td><td>${escapeHtml2(s(u.app_version)) || '<span class="muted">Unknown</span>'}</td><td class="num">${u.colleagues == null ? '<span class="muted">-</span>' : n(u.colleagues)}</td><td class="num">${n(u.share_links)}</td></tr>`
  ).join("");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const pager = `<div class="pager">${page3 > 1 ? `<a href="/users?page=${page3 - 1}${q}">Previous</a>` : ""}<span>Page ${page3} of ${pages} \xB7 ${total} ${total === 1 ? "user" : "users"}</span>${page3 < pages ? `<a href="/users?page=${page3 + 1}${q}">Next</a>` : ""}</div>`;
  return shell(
    "users",
    args.staffEmail,
    "Users",
    `<h1>Users</h1><p class="sub">Newest first. Search by email or name.</p>
<form class="search" method="get" action="/users"><input name="q" value="${escapeHtml2(search)}" placeholder="Email or name" aria-label="Search users"><button class="primary" type="submit">Search</button></form>
<div class="panel">${users.length ? `<table><thead><tr><th>Person</th><th>Signs in with</th><th>Signed up</th><th>Last sign-in</th><th>Last active</th><th class="num">Computers</th><th>App version</th><th class="num">Colleagues</th><th class="num">Share links</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">No users match.</div>'}</div>${pager}`
  );
}
__name(usersPage, "usersPage");
function userPage(staffEmail, u, now, shareBase) {
  const identities = list(u.identities);
  const mfa = list(u.mfa);
  const devices = list(u.devices);
  const shares = list(u.share_links);
  const colleagues = u.colleagues == null ? null : list(u.colleagues);
  const settings = u.settings ?? null;
  const verifiedMfa = mfa.some((f) => f.status === "verified");
  const deviceName = /* @__PURE__ */ __name((d) => d.relay_host ? '<span class="muted">Phone relay host</span>' : s(d.label) ? escapeHtml2(s(d.label)) : '<span class="muted">Unnamed computer</span>', "deviceName");
  const deviceRows = devices.map(
    (d) => `<tr><td>${deviceName(d)}</td><td>${escapeHtml2(osName(d.os))}</td><td>${escapeHtml2(s(d.app_version)) || '<span class="muted">Unknown</span>'}${d.channel ? ` <span class="pill">${escapeHtml2(s(d.channel))}</span>` : ""}</td>
<td>${when(d.first_seen_at, now)}</td><td>${when(d.last_seen_at, now)}</td><td>${when(d.last_relay_at, now)}</td><td>${when(d.last_connector_at, now)}</td></tr>`
  ).join("");
  const identityRows = identities.map(
    (i) => `<tr><td>${escapeHtml2(PROVIDER_NAMES[s(i.provider)] ?? s(i.provider))}</td><td>${escapeHtml2(s(i.username) || s(i.email))}</td><td>${when(i.created_at, now)}</td><td>${when(i.last_sign_in_at, now)}</td></tr>`
  ).join("");
  const colleagueBody = colleagues === null ? '<div class="empty">Colleague sync is not switched on in the cloud yet.</div>' : colleagues.length ? `<table><thead><tr><th>Name</th><th>Role</th><th>Agent</th><th>Last synced</th></tr></thead><tbody>${colleagues.map(
    (c) => `<tr><td>${escapeHtml2(s(c.name))}</td><td>${escapeHtml2(s(c.role)) || '<span class="muted">-</span>'}</td><td>${escapeHtml2(s(c.agent))}</td><td>${when(c.updated_at, now)}</td></tr>`
  ).join("")}</tbody></table>` : '<div class="empty">No synced colleagues.</div>';
  const shareRows = shares.map((a) => {
    const live = Date.parse(s(a.expires_at)) > now;
    const title = escapeHtml2(s(a.title) || s(a.slug));
    return `<tr><td class="wrap">${live ? `<a href="${escapeHtml2(`${shareBase}/${encodeURIComponent(s(a.slug))}`)}" target="_blank" rel="noopener noreferrer">${title}</a>` : title}</td><td>${s(a.type) === "text/markdown" ? "Markdown" : "HTML"}</td><td class="num">${bytes(a.bytes)}</td><td>${when(a.created_at, now)}</td><td>${when(a.updated_at, now)}</td><td>${live ? when(a.expires_at, now) : '<span class="pill">Expired</span>'}</td></tr>`;
  }).join("");
  return shell(
    "users",
    staffEmail,
    s(u.email) || "User",
    `<p class="sub"><a href="/users">Users</a></p>
<h1>${escapeHtml2(s(u.email) || "(no email)")}</h1><p class="sub">${escapeHtml2(s(u.name))}${u.is_staff ? ' <span class="pill ok">Staff</span>' : ""}${u.banned_until ? ' <span class="pill warn">Suspended</span>' : ""}</p>
<div class="panel"><dl>
<dt>User id</dt><dd>${escapeHtml2(s(u.id))}</dd>
<dt>Signs in with</dt><dd>${providers(u.providers)}</dd>
<dt>Signed up</dt><dd>${when(u.created_at, now)}</dd>
<dt>Last sign-in</dt><dd>${when(u.last_sign_in_at, now)}</dd>
<dt>Email confirmed</dt><dd>${when(u.email_confirmed_at, now)}</dd>
<dt>Two-step sign-in</dt><dd>${verifiedMfa ? '<span class="pill ok">On</span>' : '<span class="pill">Off</span>'}</dd>
<dt>Settings sync</dt><dd>${settings ? `${n(settings.keys)} settings, version ${n(settings.revision)}, last synced ${when(settings.updated_at, now)}` : '<span class="muted">Not used</span>'}</dd>
</dl></div>
<h2>Computers</h2><div class="panel">${devices.length ? `<table><thead><tr><th>Computer</th><th>System</th><th>App version</th><th>First seen</th><th>Last seen</th><th>Phone relay used</th><th>GitHub connector used</th></tr></thead><tbody>${deviceRows}</tbody></table>` : '<div class="empty">No computers reported yet. Computers show up after they refresh their sign-in on an app version that reports them.</div>'}</div>
<h2>Sign-in methods</h2><div class="panel">${identities.length ? `<table><thead><tr><th>Method</th><th>Account</th><th>Linked</th><th>Last used</th></tr></thead><tbody>${identityRows}</tbody></table>` : '<div class="empty">None.</div>'}</div>
<h2>Synced colleagues</h2><div class="panel">${colleagueBody}</div>
<h2>Share links</h2><div class="panel">${shares.length ? `<table><thead><tr><th>Title</th><th>Type</th><th class="num">Size</th><th>Created</th><th>Updated</th><th>Expires</th></tr></thead><tbody>${shareRows}</tbody></table>` : '<div class="empty">No share links.</div>'}</div>
<p class="note">Privacy: this page never shows chats, setting values, colleague personality files, share page contents or tokens. Opening it is recorded in the audit log.</p>`
  );
}
__name(userPage, "userPage");
function staffPage(staffEmail, staff, now) {
  return shell(
    "staff",
    staffEmail,
    "Staff",
    `<h1>Staff</h1><p class="sub">People who can open this portal. Everyone here must use two-step sign-in.</p>
<div class="panel"><table><thead><tr><th>Email</th><th>Role</th><th>Added</th></tr></thead><tbody>${staff.map(
      (m) => `<tr><td><a href="/users/${encodeURIComponent(m.userId)}">${escapeHtml2(m.email)}</a></td><td>Super admin</td><td>${when(m.addedAt, now)}</td></tr>`
    ).join("")}</tbody></table></div>
<p class="note">To add someone: they sign in to OctoTEK once, then run this in the Supabase SQL editor:<br><code>insert into public.octotek_staff (user_id, email) select id, email from auth.users where email = 'name@octotek.io';</code></p>`
  );
}
__name(staffPage, "staffPage");
var ACTION_NAMES = {
  sign_in: "Signed in",
  sign_out: "Signed out",
  mfa_enrolled: "Turned on two-step sign-in",
  view_users: "Opened the user list",
  search_users: "Searched users",
  view_user: "Opened a user"
};
function auditPage(staffEmail, rows, now) {
  return shell(
    "audit",
    staffEmail,
    "Audit log",
    `<h1>Audit log</h1><p class="sub">The last 200 things staff did in this portal.</p>
<div class="panel">${rows.length ? `<table><thead><tr><th>When</th><th>Staff</th><th>Action</th><th>Details</th></tr></thead><tbody>${rows.map(
      (r) => `<tr><td>${when(r.at, now)}</td><td>${escapeHtml2(r.staffEmail)}</td><td>${escapeHtml2(ACTION_NAMES[r.action] ?? r.action)}</td><td class="wrap">${r.targetUserId ? `<a href="/users/${encodeURIComponent(r.targetUserId)}">${escapeHtml2(r.detail ?? r.targetUserId)}</a>` : escapeHtml2(r.detail ?? "")}</td></tr>`
    ).join("")}</tbody></table>` : '<div class="empty">Nothing yet.</div>'}</div>`
  );
}
__name(auditPage, "auditPage");

// src/types.ts
var UpstreamError = class extends Error {
  constructor(status, code) {
    super(`upstream_${status}${code ? `_${code}` : ""}`);
    this.status = status;
    this.code = code;
    this.name = "UpstreamError";
  }
  status;
  code;
  static {
    __name(this, "UpstreamError");
  }
};

// src/admin.ts
var SESSION_COOKIE = "__Host-octotek-admin";
var PENDING_COOKIE = "__Host-octotek-admin-pending";
var ADMIN_SESSION_MAX_MS = 12 * 60 * 6e4;
var PENDING_MAX_MS = 15 * 6e4;
var PAGE_SIZE2 = 50;
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var ADMIN_CALLBACK_FLAG = "admin";
function page2(status, body, cookies = []) {
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "content-security-policy": ADMIN_CSP,
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "x-robots-tag": "noindex, nofollow"
  });
  for (const cookie2 of cookies) headers.append("set-cookie", cookie2);
  return new Response(body, { status, headers });
}
__name(page2, "page");
function redirect(location, cookies = []) {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const cookie2 of cookies) headers.append("set-cookie", cookie2);
  return new Response(null, { status: 303, headers });
}
__name(redirect, "redirect");
function cookie(name, value, maxAgeMs) {
  return `${name}=${value}; Path=/; Max-Age=${Math.max(0, Math.floor(maxAgeMs / 1e3))}; Secure; HttpOnly; SameSite=Lax`;
}
__name(cookie, "cookie");
var clear = /* @__PURE__ */ __name((name) => cookie(name, "", 0), "clear");
function readCookie(request, name) {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}
__name(readCookie, "readCookie");
function open(request, name, secret) {
  const raw = readCookie(request, name);
  if (!raw) return null;
  try {
    return JSON.parse(unseal(raw, `admin:${secret}`));
  } catch {
    return null;
  }
}
__name(open, "open");
var close = /* @__PURE__ */ __name((value, secret) => seal(JSON.stringify(value), `admin:${secret}`), "close");
function tokenClaims(token) {
  try {
    const payload = token.split(".")[1] ?? "";
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return {};
  }
}
__name(tokenClaims, "tokenClaims");
function isSameOrigin(request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  return !!origin && origin !== "null" && origin === new URL(request.url).origin;
}
__name(isSameOrigin, "isSameOrigin");
async function readForm(request) {
  return new URLSearchParams((await request.text()).slice(0, 4096));
}
__name(readForm, "readForm");
var PORTAL_PATHS = /* @__PURE__ */ new Set(["/", "/login", "/verify", "/mfa", "/sign-out", "/users", "/staff", "/audit"]);
function isAdminPath(path) {
  return PORTAL_PATHS.has(path) || /^\/users\/[^/]+$/.test(path);
}
__name(isAdminPath, "isAdminPath");
function createAdminHandler(deps) {
  const { config, auth, mfa, store, now } = deps;
  const secret = config.codeSecret;
  const sessionCookie = /* @__PURE__ */ __name((session, startedAt) => cookie(
    SESSION_COOKIE,
    close(
      { a: session.accessToken, r: session.refreshToken, e: session.expiresAt, s: startedAt },
      secret
    ),
    startedAt + ADMIN_SESSION_MAX_MS - now()
  ), "sessionCookie");
  async function signedIn(request) {
    const session = open(request, SESSION_COOKIE, secret);
    if (!session || session.s + ADMIN_SESSION_MAX_MS <= now()) {
      return { kind: "none", cookies: session ? [clear(SESSION_COOKIE)] : [] };
    }
    const cookies = [];
    let current = session;
    if (current.e - 6e4 <= now()) {
      try {
        const fresh = await auth.refresh(current.r);
        current = { a: fresh.accessToken, r: fresh.refreshToken, e: fresh.expiresAt, s: session.s };
        cookies.push(sessionCookie(fresh, session.s));
      } catch (error) {
        if (error instanceof UpstreamError && error.status < 500) {
          return { kind: "none", cookies: [clear(SESSION_COOKIE)] };
        }
        throw error;
      }
    }
    let user;
    try {
      user = await auth.getUser(current.a);
    } catch (error) {
      if (error instanceof UpstreamError && (error.status === 401 || error.status === 403)) {
        return { kind: "none", cookies: [clear(SESSION_COOKIE)] };
      }
      throw error;
    }
    const claims = tokenClaims(current.a);
    if (claims.sub !== user.id) {
      return { kind: "none", cookies: [clear(SESSION_COOKIE)] };
    }
    const staff = await store.staffByUserId(user.id);
    if (!staff) {
      await auth.logout(current.a).catch(() => void 0);
      return { kind: "denied", cookies: [clear(SESSION_COOKIE)] };
    }
    return { kind: claims.aal === "aal2" ? "admin" : "mfa", session: current, user, staff, cookies };
  }
  __name(signedIn, "signedIn");
  async function mfaStep(session, cookies, error) {
    const factors = (await mfa.listFactors(session.a)).filter((f) => f.type === "totp");
    const verified = factors.find((f) => f.status === "verified");
    if (verified) {
      return page2(error ? 400 : 200, mfaChallengePage(verified.id, error), cookies);
    }
    for (const factor of factors) {
      await mfa.unenroll(session.a, factor.id).catch(() => void 0);
    }
    const enrollment = await mfa.enrollTotp(session.a);
    return page2(error ? 400 : 200, mfaEnrollPage({ ...enrollment, error }), cookies);
  }
  __name(mfaStep, "mfaStep");
  async function startSession(fresh) {
    return redirect("/", [clear(PENDING_COOKIE), sessionCookie(fresh, now())]);
  }
  __name(startSession, "startSession");
  async function signIn(request, url) {
    const email = ((await readForm(request)).get("email") ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return page2(400, signInPage("Enter a valid email address."));
    }
    const verifier = randomToken();
    if (await store.staffByEmail(email)) {
      const back = new URL("/v1/desktop/auth/oauth-callback", config.publicUrl || url.origin);
      back.searchParams.set(ADMIN_CALLBACK_FLAG, "1");
      try {
        await auth.sendEmailCode(email, back.toString(), sha256Base64Url(verifier));
      } catch (error) {
        const message = error instanceof UpstreamError && error.status === 429 ? "Too many codes were sent. Wait a minute and try again." : "We could not send a code right now. Try again in a moment.";
        return page2(502, signInPage(message));
      }
    }
    const pending = { email, verifier, exp: now() + PENDING_MAX_MS };
    return page2(200, emailCodePage(email), [
      cookie(PENDING_COOKIE, close(pending, secret), PENDING_MAX_MS)
    ]);
  }
  __name(signIn, "signIn");
  function livePending(request) {
    const pending = open(request, PENDING_COOKIE, secret);
    return pending && pending.exp > now() ? pending : null;
  }
  __name(livePending, "livePending");
  async function verifyEmail(request) {
    const pending = livePending(request);
    if (!pending) {
      return page2(400, signInPage("That sign-in expired. Enter your email again."), [
        clear(PENDING_COOKIE)
      ]);
    }
    const code = ((await readForm(request)).get("code") ?? "").replace(/\s+/g, "");
    let fresh;
    try {
      fresh = await auth.verifyEmailCode(pending.email, code);
    } catch {
      return page2(
        400,
        emailCodePage(pending.email, "That code did not work. Check it and try again.")
      );
    }
    return startSession(fresh);
  }
  __name(verifyEmail, "verifyEmail");
  async function emailLink(request, url) {
    const pending = livePending(request);
    const authCode = url.searchParams.get("code");
    if (!pending || !authCode) {
      return page2(
        400,
        adminMessagePage(
          "Sign-in link expired",
          "Open the link in the browser where you asked for it, or enter the code instead."
        ),
        [clear(PENDING_COOKIE)]
      );
    }
    try {
      return await startSession(await auth.exchangeOAuthCode(authCode, pending.verifier));
    } catch {
      return page2(
        400,
        adminMessagePage("Sign-in link expired", "Ask for a new code and try again."),
        [clear(PENDING_COOKIE)]
      );
    }
  }
  __name(emailLink, "emailLink");
  async function verifyMfa(request) {
    const who = await signedIn(request);
    if (who.kind === "none") return redirect("/", who.cookies);
    if (who.kind === "denied") return page2(403, noAccess(), who.cookies);
    if (who.kind === "admin") return redirect("/", who.cookies);
    const form = await readForm(request);
    const factorId = form.get("factor") ?? "";
    const code = (form.get("code") ?? "").replace(/\s+/g, "");
    const before = await mfa.listFactors(who.session.a);
    const factor = before.find((f) => f.id === factorId && f.type === "totp");
    if (!factor || !/^\d{6}$/.test(code)) {
      return mfaStep(
        who.session,
        who.cookies,
        "Enter the 6-digit code from your authenticator app."
      );
    }
    let fresh;
    try {
      fresh = await mfa.verifyTotp(who.session.a, factorId, code);
    } catch (error) {
      if (error instanceof UpstreamError && error.status < 500) {
        return factor.status === "verified" ? page2(
          400,
          mfaChallengePage(
            factorId,
            "That code did not work. Try the newest code in your app."
          ),
          who.cookies
        ) : mfaStep(
          who.session,
          who.cookies,
          "That code did not work. Scan this new QR code and try again."
        );
      }
      throw error;
    }
    await store.audit({
      staffUserId: who.user.id,
      staffEmail: who.staff.email,
      action: factor.status === "verified" ? "sign_in" : "mfa_enrolled"
    });
    return redirect("/", [sessionCookie(fresh, who.session.s)]);
  }
  __name(verifyMfa, "verifyMfa");
  async function signOut(request) {
    const session = open(request, SESSION_COOKIE, secret);
    if (session) {
      const user = await auth.getUser(session.a).catch(() => null);
      const staff = user ? await store.staffByUserId(user.id).catch(() => null) : null;
      if (user && staff) {
        await store.audit({ staffUserId: user.id, staffEmail: staff.email, action: "sign_out" }).catch(() => void 0);
      }
      await auth.logout(session.a).catch(() => void 0);
    }
    return redirect("/", [clear(SESSION_COOKIE), clear(PENDING_COOKIE)]);
  }
  __name(signOut, "signOut");
  const noAccess = /* @__PURE__ */ __name(() => adminMessagePage(
    "No admin access",
    "This account is not on the OctoTEK staff list. You have been signed out."
  ), "noAccess");
  async function adminPage(request, url, path) {
    const who = await signedIn(request);
    if (who.kind === "none") {
      return path === "/login" ? page2(200, signInPage(), who.cookies) : redirect("/login", who.cookies);
    }
    if (path === "/login") return redirect("/", who.cookies);
    if (who.kind === "denied") return page2(403, noAccess(), who.cookies);
    if (who.kind === "mfa") return mfaStep(who.session, who.cookies);
    const staffEmail = who.staff.email;
    const audit = /* @__PURE__ */ __name((action, targetUserId, detail) => store.audit({ staffUserId: who.user.id, staffEmail, action, targetUserId, detail }), "audit");
    const t = now();
    if (path === "/") {
      return page2(200, overviewPage(staffEmail, await store.overview()), who.cookies);
    }
    if (path === "/users") {
      const search = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
      const pageNumber = Math.max(
        1,
        Math.min(1e4, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1)
      );
      const result = await store.users(search, PAGE_SIZE2, (pageNumber - 1) * PAGE_SIZE2);
      await audit(search ? "search_users" : "view_users", void 0, search || void 0);
      return page2(
        200,
        usersPage({
          staffEmail,
          search,
          page: pageNumber,
          pageSize: PAGE_SIZE2,
          total: result.total,
          users: result.users,
          now: t
        }),
        who.cookies
      );
    }
    const userMatch = /^\/users\/([^/]+)$/.exec(path);
    if (userMatch) {
      const id = decodeURIComponent(userMatch[1]);
      const found = UUID.test(id) ? await store.user(id) : null;
      if (!found) {
        return page2(
          404,
          adminMessagePage("User not found", "That user does not exist."),
          who.cookies
        );
      }
      await audit("view_user", id, typeof found.email === "string" ? found.email : void 0);
      const shareBase = config.shareUrl || `${config.publicUrl || url.origin}/a`;
      return page2(200, userPage(staffEmail, found, t, shareBase), who.cookies);
    }
    if (path === "/staff") {
      return page2(200, staffPage(staffEmail, await store.listStaff(), t), who.cookies);
    }
    if (path === "/audit") {
      return page2(200, auditPage(staffEmail, await store.recentAudit(200), t), who.cookies);
    }
    return page2(
      404,
      adminMessagePage("Page not found", "That admin page does not exist."),
      who.cookies
    );
  }
  __name(adminPage, "adminPage");
  async function handle(request, url, path) {
    if (!isAdminPath(path)) return null;
    try {
      if (request.method === "GET") {
        return await adminPage(request, url, path);
      }
      if (request.method !== "POST") {
        return page2(405, adminMessagePage("Not allowed", "That request is not allowed here."));
      }
      if (!isSameOrigin(request)) {
        return page2(
          403,
          adminMessagePage("Request blocked", "Open the admin portal directly and try again.")
        );
      }
      switch (path) {
        case "/login":
          return await signIn(request, url);
        case "/verify":
          return await verifyEmail(request);
        case "/mfa":
          return await verifyMfa(request);
        case "/sign-out":
          return await signOut(request);
        default:
          return page2(404, adminMessagePage("Page not found", "That admin page does not exist."));
      }
    } catch (error) {
      console.error("octotek-admin", path, error instanceof Error ? error.message : error);
      return page2(
        502,
        adminMessagePage(
          "Something went wrong",
          "The admin portal could not reach its database. Try again in a moment."
        )
      );
    }
  }
  __name(handle, "handle");
  return { handle, emailLink };
}
__name(createAdminHandler, "createAdminHandler");

// src/device-report.ts
var CLIENT_REPORT_HEADER = "x-octotek-client";
var VERSION = /^[0-9A-Za-z.+-]{1,64}$/;
var OS = /^[a-z0-9]{1,16}-[a-z0-9_]{1,16}$/;
var CHANNEL = /^[a-z0-9-]{1,32}$/;
function parseClientReport(header) {
  const out = {};
  for (const part of (header ?? "").slice(0, 1024).split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === "v" && VERSION.test(value)) out.appVersion = value;
    else if (key === "os" && OS.test(value)) out.os = value;
    else if (key === "ch" && CHANNEL.test(value)) out.channel = value;
    else if (key === "label") {
      try {
        const label = decodeURIComponent(value).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 128);
        if (label) out.label = label;
      } catch {
      }
    }
  }
  return out;
}
__name(parseClientReport, "parseClientReport");
function deviceReport(request, userId, deviceKey, kind) {
  const relay = deviceKey.startsWith("relay:");
  if (relay ? !isRelayHostId(deviceKey.slice(6)) : !isConnectorMachineId(deviceKey)) {
    return null;
  }
  return {
    userId,
    deviceKey,
    kind,
    // A relay host id is not an install id, so the app's details would label the wrong row.
    ...relay ? {} : parseClientReport(request.headers.get(CLIENT_REPORT_HEADER))
  };
}
__name(deviceReport, "deviceReport");

// src/handler.ts
var REQUEST_TTL_MS = 15 * 6e4;
var CODE_TTL_MS = 2 * 6e4;
var MAX_SETTINGS_BYTES = 256 * 1024;
var MAX_COLLEAGUE_BYTES = 3 * 1024 * 1024;
var COLLEAGUE_SYNC_FLAG = "octotek.colleagueSync";
var COLLEAGUE_PATH = /^\/v1\/octotek\/colleagues\/([a-z0-9-]{8,64})$/;
var SETTINGS_SYNC_FLAG = "octotek.settingsSync";
var SETTINGS_CALLS_PER_MINUTE = 30;
var SETTINGS_RATE_WINDOW_MS = 6e4;
function json2(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}
__name(json2, "json");
function html(status, body) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-frame-options": "DENY",
      "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; script-src '${CODE_SCRIPT_HASH}'; img-src data:; form-action 'self' http://127.0.0.1:* http://localhost:*; base-uri 'none'; frame-ancestors 'none'`
    }
  });
}
__name(html, "html");
function redirect2(location) {
  return new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });
}
__name(redirect2, "redirect");
function isLoopbackRedirect(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "[::1]") && url.port !== "" && url.pathname === "/auth/callback" && url.search === "" && url.hash === "";
  } catch {
    return false;
  }
}
__name(isLoopbackRedirect, "isLoopbackRedirect");
function displayNameOf(user) {
  const meta = user.user_metadata ?? {};
  for (const key of ["full_name", "name", "user_name"]) {
    const value = meta[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return void 0;
}
__name(displayNameOf, "displayNameOf");
function cloudSummary(user, now) {
  return {
    cloudProfileId: user.id,
    userId: user.id,
    email: user.email ?? "",
    displayName: displayNameOf(user),
    activeOrgId: user.id,
    activeOrgName: "Personal",
    linkedAt: now
  };
}
__name(cloudSummary, "cloudSummary");
function organizations(user) {
  return [{ orgId: user.id, name: "Personal", role: "owner" }];
}
__name(organizations, "organizations");
function capabilities(now) {
  return {
    flags: { [SETTINGS_SYNC_FLAG]: true, [COLLEAGUE_SYNC_FLAG]: true, "relay.use": true },
    refreshedAt: now
  };
}
__name(capabilities, "capabilities");
function sessionBody(session, now) {
  return {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    expiresAt: session.expiresAt,
    cloud: cloudSummary(session.user, now),
    organizations: organizations(session.user),
    capabilities: capabilities(now)
  };
}
__name(sessionBody, "sessionBody");
function bearer(request) {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : null;
}
__name(bearer, "bearer");
async function readJson(request, maxBytes = MAX_SETTINGS_BYTES) {
  const text = await request.text();
  if (text.length > maxBytes + 4096) {
    throw new HttpError(413, "body_too_large");
  }
  if (!text) {
    return {};
  }
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}
__name(readJson, "readJson");
async function readForm2(request) {
  const text = await request.text();
  return new URLSearchParams(text.slice(0, 8192));
}
__name(readForm2, "readForm");
var HttpError = class extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
  status;
  code;
  static {
    __name(this, "HttpError");
  }
};
function str(value) {
  return typeof value === "string" ? value.trim() : "";
}
__name(str, "str");
function createHandler(deps) {
  const { config, auth, store } = deps;
  const now = deps.now ?? Date.now;
  const admin = deps.admin ? createAdminHandler({ config, auth, mfa: deps.admin.mfa, store: deps.admin.store, now }) : null;
  function noteDevice(defer, report) {
    if (!report || !deps.admin) return;
    defer(
      deps.admin.store.recordDevice(report).catch(
        (error) => console.error("octotek-login device", error instanceof Error ? error.message : error)
      )
    );
  }
  __name(noteDevice, "noteDevice");
  async function liveRequest(id) {
    if (!id) {
      return null;
    }
    const pending = await store.getRequest(id);
    return pending && pending.expiresAt > now() ? pending : null;
  }
  __name(liveRequest, "liveRequest");
  const callbackUrl = /* @__PURE__ */ __name((origin, id) => `${config.publicUrl || origin}/v1/desktop/auth/oauth-callback?request=${encodeURIComponent(id)}`, "callbackUrl");
  const url0 = /* @__PURE__ */ __name((request) => new URL(request.url).origin, "url0");
  const expiredPage = /* @__PURE__ */ __name(() => html(
    410,
    messagePage(
      "This sign-in has already finished or expired",
      "Go back to OctoTEK. If you are not signed in yet, choose Sign in again."
    )
  ), "expiredPage");
  async function finish(requestId, session) {
    const pending = await store.takeRequest(requestId);
    if (!pending || pending.expiresAt <= now()) {
      return expiredPage();
    }
    const code = randomToken();
    await store.createCode({
      codeHash: sha256Hex(code),
      clientId: pending.clientId,
      redirectUri: pending.redirectUri,
      codeChallenge: pending.codeChallenge,
      sealedSession: seal(JSON.stringify(session), config.codeSecret),
      expiresAt: now() + CODE_TTL_MS
    });
    const target = new URL(pending.redirectUri);
    target.searchParams.set("code", code);
    target.searchParams.set("state", pending.state);
    return redirect2(target.toString());
  }
  __name(finish, "finish");
  async function authorize(url) {
    const p = url.searchParams;
    const redirectUri = p.get("redirect_uri") ?? "";
    if (p.get("client_id") !== config.clientId || !isLoopbackRedirect(redirectUri)) {
      return html(
        400,
        messagePage("Sign-in request not valid", "Open sign-in from the OctoTEK app.")
      );
    }
    const state = p.get("state") ?? "";
    const challenge = p.get("code_challenge") ?? "";
    if (p.get("response_type") !== "code" || p.get("code_challenge_method") !== "S256" || !state || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
      const back = new URL(redirectUri);
      back.searchParams.set("error", "invalid_request");
      if (state) back.searchParams.set("state", state);
      return redirect2(back.toString());
    }
    const id = randomToken();
    await store.createRequest({
      id,
      clientId: config.clientId,
      redirectUri,
      state,
      codeChallenge: challenge,
      nonce: p.get("nonce") ?? "",
      localProfileId: p.get("local_profile_id") ?? "",
      expiresAt: now() + REQUEST_TTL_MS
    });
    return html(200, emailPage({ requestId: id, providers: config.oauthProviders }));
  }
  __name(authorize, "authorize");
  async function email(request) {
    const form = await readForm2(request);
    const id = form.get("request") ?? "";
    const address = (form.get("email") ?? "").trim().toLowerCase();
    if (!await liveRequest(id)) {
      return expiredPage();
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) {
      return html(
        400,
        emailPage({
          requestId: id,
          providers: config.oauthProviders,
          error: "Enter a valid email address."
        })
      );
    }
    const verifier = randomToken();
    await store.setRequestVerifier(id, verifier);
    try {
      await auth.sendEmailCode(address, callbackUrl(url0(request), id), sha256Base64Url(verifier));
    } catch (error) {
      const message = error instanceof UpstreamError && error.status === 429 ? "Too many codes were sent. Wait a minute and try again." : "We could not send a code right now. Try again in a moment.";
      return html(
        502,
        emailPage({ requestId: id, providers: config.oauthProviders, error: message })
      );
    }
    return html(200, codePage({ requestId: id, email: address }));
  }
  __name(email, "email");
  async function verify(request) {
    const form = await readForm2(request);
    const id = form.get("request") ?? "";
    const address = (form.get("email") ?? "").trim().toLowerCase();
    const code = (form.get("code") ?? "").replace(/\s+/g, "");
    if (!await liveRequest(id)) {
      return expiredPage();
    }
    let session;
    try {
      session = await auth.verifyEmailCode(address, code);
    } catch {
      return html(
        400,
        codePage({
          requestId: id,
          email: address,
          error: "That code did not work. Check it and try again."
        })
      );
    }
    return finish(id, session);
  }
  __name(verify, "verify");
  async function oauthStart(url) {
    const id = url.searchParams.get("request") ?? "";
    const provider = url.searchParams.get("provider") ?? "";
    if (!config.oauthProviders.includes(provider)) {
      return html(
        400,
        messagePage("Sign-in option not available", "Use your email address instead.")
      );
    }
    if (!await liveRequest(id)) {
      return expiredPage();
    }
    const verifier = randomToken();
    await store.setRequestVerifier(id, verifier);
    const back = callbackUrl(url.origin, id);
    return redirect2(auth.oauthAuthorizeUrl(provider, back, sha256Base64Url(verifier)));
  }
  __name(oauthStart, "oauthStart");
  async function oauthCallback(url) {
    const id = url.searchParams.get("request") ?? "";
    const pending = await liveRequest(id);
    if (!pending || !pending.supabaseVerifier) {
      return expiredPage();
    }
    const authCode = url.searchParams.get("code");
    if (!authCode) {
      return html(
        200,
        emailPage({
          requestId: id,
          providers: config.oauthProviders,
          error: "That sign-in was cancelled or failed. Try again."
        })
      );
    }
    let session;
    try {
      session = await auth.exchangeOAuthCode(authCode, pending.supabaseVerifier);
    } catch {
      return html(
        200,
        emailPage({
          requestId: id,
          providers: config.oauthProviders,
          error: "That sign-in failed. Try again."
        })
      );
    }
    return finish(id, session);
  }
  __name(oauthCallback, "oauthCallback");
  async function cancel(url) {
    const pending = await store.takeRequest(url.searchParams.get("request") ?? "");
    if (!pending) {
      return html(200, messagePage("Sign-in cancelled", "You can close this tab."));
    }
    const back = new URL(pending.redirectUri);
    back.searchParams.set("error", "access_denied");
    back.searchParams.set("state", pending.state);
    return redirect2(back.toString());
  }
  __name(cancel, "cancel");
  async function sessionExchange(request, defer) {
    const body = await readJson(request);
    const code = str(body.code);
    const verifier = str(body.codeVerifier);
    if (!code || !verifier) {
      return json2(400, { error: "invalid_request" });
    }
    const issued = await store.takeCode(sha256Hex(code));
    if (!issued || issued.expiresAt <= now() || issued.redirectUri !== str(body.redirectUri) || !verifyPkce(issued.codeChallenge, verifier)) {
      return json2(400, { error: "invalid_grant" });
    }
    const session = JSON.parse(unseal(issued.sealedSession, config.codeSecret));
    noteDevice(defer, deviceReport(request, session.user.id, str(body.machineId), "seen"));
    return json2(200, sessionBody(session, now()));
  }
  __name(sessionExchange, "sessionExchange");
  async function refresh(request, defer) {
    const body = await readJson(request);
    const refreshToken = str(body.refreshToken);
    if (!refreshToken) {
      return json2(401, { error: "invalid_refresh_token" });
    }
    try {
      const session = await auth.refresh(refreshToken);
      noteDevice(defer, deviceReport(request, session.user.id, str(body.machineId), "seen"));
      return json2(200, sessionBody(session, now()));
    } catch (error) {
      if (error instanceof UpstreamError && (error.status === 400 || error.status === 401)) {
        return json2(401, { error: "invalid_refresh_token" });
      }
      throw error;
    }
  }
  __name(refresh, "refresh");
  async function requireUser(request) {
    const token = bearer(request);
    if (!token) {
      throw new HttpError(401, "missing_access_token");
    }
    try {
      return { token, user: await auth.getUser(token) };
    } catch (error) {
      if (error instanceof UpstreamError && (error.status === 401 || error.status === 403)) {
        throw new HttpError(401, "invalid_access_token");
      }
      throw error;
    }
  }
  __name(requireUser, "requireUser");
  async function relayToken(request, defer) {
    const { user } = await requireUser(request);
    const body = await readJson(request);
    const relayHostId = str(body.relayHostId);
    if (!isRelayHostId(relayHostId) || relayHostIdFor(str(body.hostPublicKeyB64)) !== relayHostId) {
      return json2(400, { error: "invalid_request" });
    }
    noteDevice(defer, deviceReport(request, user.id, `relay:${relayHostId}`, "relay"));
    return json2(
      200,
      mintRelayToken({
        codeSecret: config.codeSecret,
        issuer: config.publicUrl || url0(request),
        userId: user.id,
        relayHostId,
        now: now()
      })
    );
  }
  __name(relayToken, "relayToken");
  async function connectorToken(request, defer) {
    const { user } = await requireUser(request);
    const machineId = str((await readJson(request)).machineId);
    if (!isConnectorMachineId(machineId)) {
      return json2(400, { error: "invalid_request" });
    }
    noteDevice(defer, deviceReport(request, user.id, machineId, "connector"));
    return json2(
      200,
      mintConnectorToken({
        codeSecret: config.codeSecret,
        issuer: config.publicUrl || url0(request),
        userId: user.id,
        machineId,
        now: now()
      })
    );
  }
  __name(connectorToken, "connectorToken");
  async function capabilitiesRoute(request) {
    const { user } = await requireUser(request);
    return json2(200, {
      cloud: cloudSummary(user, now()),
      organizations: organizations(user),
      capabilities: capabilities(now())
    });
  }
  __name(capabilitiesRoute, "capabilitiesRoute");
  async function profile(request) {
    const { token } = await requireUser(request);
    const body = await readJson(request);
    const name = str(body.name).slice(0, 120);
    if (name) {
      await auth.updateDisplayName(token, name);
    }
    const refreshToken = str(body.refreshToken);
    if (!refreshToken) {
      return json2(400, { error: "invalid_request" });
    }
    return json2(200, sessionBody(await auth.refresh(refreshToken), now()));
  }
  __name(profile, "profile");
  async function org(request) {
    const { user } = await requireUser(request);
    const body = await readJson(request);
    if (str(body.orgId) !== user.id) {
      return json2(404, { error: "org_not_found" });
    }
    return json2(200, {
      cloud: cloudSummary(user, now()),
      organizations: organizations(user),
      capabilities: capabilities(now())
    });
  }
  __name(org, "org");
  async function logout(request) {
    const token = bearer(request);
    if (token) {
      await auth.logout(token).catch(() => void 0);
    }
    return json2(200, { ok: true });
  }
  __name(logout, "logout");
  const settingsCalls = /* @__PURE__ */ new Map();
  function settingsRateLimited(userId) {
    const at2 = now();
    const recent = (settingsCalls.get(userId) ?? []).filter(
      (time) => at2 - time < SETTINGS_RATE_WINDOW_MS
    );
    if (recent.length >= SETTINGS_CALLS_PER_MINUTE) {
      settingsCalls.set(userId, recent);
      return true;
    }
    recent.push(at2);
    settingsCalls.set(userId, recent);
    if (settingsCalls.size > 1e4) {
      settingsCalls.clear();
    }
    return false;
  }
  __name(settingsRateLimited, "settingsRateLimited");
  async function settings(request) {
    const { token, user } = await requireUser(request);
    if (settingsRateLimited(user.id)) {
      const limited = json2(429, { error: "too_many_requests" });
      limited.headers.set("retry-after", String(SETTINGS_RATE_WINDOW_MS / 1e3));
      return limited;
    }
    if (request.method === "GET") {
      const document = await store.getSettings(token, user.id);
      return json2(200, document ?? emptySettings());
    }
    if (request.method !== "PUT") {
      return json2(405, { error: "method_not_allowed" });
    }
    const body = await readJson(request);
    const parsed = parseSettingsUpload(body);
    if (!parsed) {
      return json2(400, { error: "invalid_settings" });
    }
    if (JSON.stringify(parsed.values).length > MAX_SETTINGS_BYTES) {
      return json2(413, { error: "settings_too_large" });
    }
    const current = await store.getSettings(token, user.id);
    if (current && sortedJson(current.values) === sortedJson(parsed.values) && sortedJson(current.updatedAt) === sortedJson(parsed.updatedAt)) {
      return json2(200, current);
    }
    const result = await store.saveSettings(
      token,
      parsed.baseRevision,
      parsed.values,
      parsed.updatedAt
    );
    return result.status === "saved" ? json2(200, result.document) : json2(409, { error: "revision_conflict", current: result.current });
  }
  __name(settings, "settings");
  async function colleagues(request) {
    const { token, user } = await requireUser(request);
    return json2(200, { colleagues: await store.listColleagues(token, user.id) });
  }
  __name(colleagues, "colleagues");
  async function colleague(request, syncId) {
    const { token, user } = await requireUser(request);
    if (request.method === "GET") {
      const found = await store.getColleague(token, user.id, syncId);
      return found ? json2(200, found) : json2(404, { error: "not_found" });
    }
    if (request.method !== "PUT") {
      return json2(405, { error: "method_not_allowed" });
    }
    const parsed = parseColleagueUpload(syncId, await readJson(request, MAX_COLLEAGUE_BYTES));
    if (!parsed) {
      return json2(400, { error: "invalid_colleague" });
    }
    if (JSON.stringify(parsed.data ?? null).length > MAX_COLLEAGUE_BYTES) {
      return json2(413, { error: "colleague_too_large" });
    }
    const result = await store.saveColleague(token, parsed);
    return result.status === "saved" ? json2(200, result.colleague) : json2(409, { error: "stale", current: result.current });
  }
  __name(colleague, "colleague");
  return /* @__PURE__ */ __name(async function handle(request, defer = (work) => void work) {
    const url = new URL(request.url);
    const routed = url.searchParams.get("__path");
    const path = url.pathname.startsWith("/v1/") ? url.pathname : routed ?? url.pathname;
    url.searchParams.delete("__path");
    const route = `${request.method} ${path.replace(/\/+$/, "") || "/"}`;
    const shareHost = config.shareUrl ? new URL(config.shareUrl).host : null;
    try {
      if (shareHost && url.host === shareHost) {
        if (url.pathname === "/" && request.method === "GET") {
          return html(200, messagePage("OctoTEK", "Open a shared link to see its page."));
        }
        return await handleShareHostRequest(
          request,
          url.pathname,
          { store: deps.artifacts, now },
          messagePage
        );
      }
      const adminResponse = admin ? await admin.handle(request, url, path) : null;
      if (adminResponse) {
        return adminResponse;
      }
      const artifactResponse = await handleArtifactPage(request, path, { store: deps.artifacts, now }, messagePage) ?? await handleArtifactApi(request, path.replace(/\/+$/, ""), {
        store: deps.artifacts,
        codeSecret: config.codeSecret,
        requireUserId: /* @__PURE__ */ __name(async (r) => (await requireUser(r)).user.id, "requireUserId"),
        shareUrl: /* @__PURE__ */ __name((r, slug) => config.shareUrl ? `${config.shareUrl}/${slug}` : `${config.publicUrl || url0(r)}/a/${slug}`, "shareUrl"),
        now
      });
      if (artifactResponse) {
        return artifactResponse;
      }
      switch (route) {
        case "GET /":
          return html(200, messagePage("OctoTEK sign-in", "Open OctoTEK and choose Sign in."));
        case "GET /v1/health":
          return json2(200, { ok: true });
        case "GET /v1/brand/octotek-icon.png":
          return new Response(
            Uint8Array.from(atob(ICON_PNG_BASE64), (c) => c.charCodeAt(0)),
            {
              headers: { "content-type": "image/png", "cache-control": "public, max-age=604800" }
            }
          );
        case "GET /v1/desktop/auth/authorize":
          return await authorize(url);
        case "POST /v1/desktop/auth/email":
          return await email(request);
        case "POST /v1/desktop/auth/verify":
          return await verify(request);
        case "GET /v1/desktop/auth/oauth":
          return await oauthStart(url);
        case "GET /v1/desktop/auth/oauth-callback":
          return admin && url.searchParams.get(ADMIN_CALLBACK_FLAG) === "1" ? await admin.emailLink(request, url) : await oauthCallback(url);
        case "GET /v1/desktop/auth/cancel":
          return await cancel(url);
        case "POST /v1/desktop/auth/session":
          return await sessionExchange(request, defer);
        case "POST /v1/desktop/auth/refresh":
          return await refresh(request, defer);
        case "POST /v1/desktop/auth/capabilities":
          return await capabilitiesRoute(request);
        case "POST /v1/desktop/auth/profile":
          return await profile(request);
        case "POST /v1/desktop/auth/org":
          return await org(request);
        case "POST /v1/desktop/auth/logout":
          return await logout(request);
        case "POST /v1/desktop/auth/relay-token":
          return await relayToken(request, defer);
        case "POST /v1/desktop/auth/connector-token":
          return await connectorToken(request, defer);
        case "GET /.well-known/jwks.json":
          return json2(200, relayJwks(config.codeSecret));
        case "GET /v1/octotek/settings":
        case "PUT /v1/octotek/settings":
          return await settings(request);
        case "GET /v1/octotek/colleagues":
          return await colleagues(request);
        default: {
          const colleaguePath = COLLEAGUE_PATH.exec(path.replace(/\/+$/, ""));
          if (colleaguePath && (request.method === "GET" || request.method === "PUT")) {
            return await colleague(request, colleaguePath[1]);
          }
          return json2(404, { error: "not_found" });
        }
      }
    } catch (error) {
      if (error instanceof HttpError) {
        return json2(error.status, { error: error.code });
      }
      console.error("octotek-login", route, error instanceof Error ? error.message : error);
      return json2(502, { error: "upstream_unavailable" });
    }
  }, "handle");
}
__name(createHandler, "createHandler");
function sortedJson(value) {
  const sort = /* @__PURE__ */ __name((entry) => {
    if (Array.isArray(entry)) {
      return entry.map(sort);
    }
    if (entry && typeof entry === "object") {
      const record = entry;
      return Object.fromEntries(
        Object.keys(record).sort().map((key) => [key, sort(record[key])])
      );
    }
    return entry;
  }, "sort");
  return JSON.stringify(sort(value)) ?? "null";
}
__name(sortedJson, "sortedJson");
function emptySettings() {
  return { revision: 0, values: {}, updatedAt: {} };
}
__name(emptySettings, "emptySettings");
function parseSettingsUpload(body) {
  const { baseRevision, values, updatedAt } = body;
  if (typeof baseRevision !== "number" || !Number.isInteger(baseRevision) || baseRevision < 0 || !values || typeof values !== "object" || Array.isArray(values) || !updatedAt || typeof updatedAt !== "object" || Array.isArray(updatedAt)) {
    return null;
  }
  const stamps = {};
  for (const [key, stamp] of Object.entries(updatedAt)) {
    if (typeof stamp !== "number" || !Number.isFinite(stamp)) {
      return null;
    }
    stamps[key] = stamp;
  }
  return { baseRevision, values, updatedAt: stamps };
}
__name(parseSettingsUpload, "parseSettingsUpload");
function parseColleagueUpload(syncId, body) {
  const { updatedAt, deleted, hash, data } = body;
  if (typeof updatedAt !== "number" || !Number.isSafeInteger(updatedAt) || updatedAt <= 0) {
    return null;
  }
  if (typeof deleted !== "boolean" || hash !== void 0 && typeof hash !== "string") {
    return null;
  }
  if (typeof hash === "string" && hash.length > 128) {
    return null;
  }
  if (!deleted && (!data || typeof data !== "object" || Array.isArray(data))) {
    return null;
  }
  return {
    syncId,
    updatedAt,
    deleted,
    hash: typeof hash === "string" ? hash : "",
    data: deleted ? null : data
  };
}
__name(parseColleagueUpload, "parseColleagueUpload");

// src/supabase.ts
function isLegacyJwtKey(key) {
  return !key.startsWith("sb_");
}
__name(isLegacyJwtKey, "isLegacyJwtKey");
var TIMEOUT_MS = 15e3;
async function call(fetchImpl, url, init) {
  const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const text = await response.text();
  const body = text ? safeJson(text) : null;
  if (!response.ok) {
    const record = body ?? {};
    const code = typeof record.error_code === "string" ? record.error_code : typeof record.error === "string" ? record.error : typeof record.code === "string" ? record.code : void 0;
    throw new UpstreamError(response.status, code);
  }
  return body;
}
__name(call, "call");
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
__name(safeJson, "safeJson");
function toSession(value) {
  const record = value ?? {};
  const user = record.user;
  if (typeof record.access_token !== "string" || typeof record.refresh_token !== "string" || !user || typeof user.id !== "string") {
    throw new UpstreamError(502, "supabase_session_malformed");
  }
  const expiresAt = typeof record.expires_at === "number" ? record.expires_at * 1e3 : Date.now() + (typeof record.expires_in === "number" ? record.expires_in : 3600) * 1e3;
  return {
    accessToken: record.access_token,
    refreshToken: record.refresh_token,
    expiresAt,
    user
  };
}
__name(toSession, "toSession");
function createSupabaseAuth(config, fetchImpl = fetch) {
  const auth = `${config.supabaseUrl}/auth/v1`;
  const headers = /* @__PURE__ */ __name((accessToken) => ({
    apikey: config.supabaseAnonKey,
    "content-type": "application/json",
    ...accessToken ? { authorization: `Bearer ${accessToken}` } : {}
  }), "headers");
  return {
    async sendEmailCode(email, redirectTo, codeChallenge) {
      const url = new URL(`${auth}/otp`);
      url.searchParams.set("redirect_to", redirectTo);
      await call(fetchImpl, url.toString(), {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          email,
          create_user: true,
          code_challenge: codeChallenge,
          code_challenge_method: "s256"
        })
      });
    },
    async verifyEmailCode(email, code) {
      return toSession(
        await call(fetchImpl, `${auth}/verify`, {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({ type: "email", email, token: code })
        })
      );
    },
    oauthAuthorizeUrl(provider, redirectTo, codeChallenge) {
      const url = new URL(`${auth}/authorize`);
      url.searchParams.set("provider", provider);
      url.searchParams.set("redirect_to", redirectTo);
      url.searchParams.set("code_challenge", codeChallenge);
      url.searchParams.set("code_challenge_method", "s256");
      return url.toString();
    },
    async exchangeOAuthCode(authCode, codeVerifier) {
      return toSession(
        await call(fetchImpl, `${auth}/token?grant_type=pkce`, {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({ auth_code: authCode, code_verifier: codeVerifier })
        })
      );
    },
    async refresh(refreshToken) {
      return toSession(
        await call(fetchImpl, `${auth}/token?grant_type=refresh_token`, {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({ refresh_token: refreshToken })
        })
      );
    },
    async getUser(accessToken) {
      const user = await call(fetchImpl, `${auth}/user`, {
        method: "GET",
        headers: headers(accessToken)
      });
      if (!user || typeof user.id !== "string") {
        throw new UpstreamError(401, "invalid_access_token");
      }
      return user;
    },
    async updateDisplayName(accessToken, name) {
      await call(fetchImpl, `${auth}/user`, {
        method: "PUT",
        headers: headers(accessToken),
        body: JSON.stringify({ data: { full_name: name } })
      });
    },
    async logout(accessToken) {
      await call(fetchImpl, `${auth}/logout?scope=local`, {
        method: "POST",
        headers: headers(accessToken)
      });
    }
  };
}
__name(createSupabaseAuth, "createSupabaseAuth");
function fromColleagueRow(row) {
  return {
    syncId: row.sync_id,
    updatedAt: Number(row.updated_at_ms),
    deleted: row.deleted === true,
    hash: row.hash ?? "",
    data: row.data ?? null
  };
}
__name(fromColleagueRow, "fromColleagueRow");
function fromRequestRow(row) {
  return {
    id: row.id,
    clientId: row.client_id,
    redirectUri: row.redirect_uri,
    state: row.state,
    codeChallenge: row.code_challenge,
    nonce: row.nonce,
    localProfileId: row.local_profile_id,
    ...row.supabase_verifier ? { supabaseVerifier: row.supabase_verifier } : {},
    expiresAt: Date.parse(row.expires_at)
  };
}
__name(fromRequestRow, "fromRequestRow");
function fromCodeRow(row) {
  return {
    codeHash: row.code_hash,
    clientId: row.client_id,
    redirectUri: row.redirect_uri,
    codeChallenge: row.code_challenge,
    sealedSession: row.sealed_session,
    expiresAt: Date.parse(row.expires_at)
  };
}
__name(fromCodeRow, "fromCodeRow");
function fromSettingsRow(row) {
  return {
    revision: row.revision,
    values: row.settings ?? {},
    updatedAt: row.updated_at_map ?? {}
  };
}
__name(fromSettingsRow, "fromSettingsRow");
function createSupabaseStore(config, fetchImpl = fetch) {
  const rest = `${config.supabaseUrl}/rest/v1`;
  const service = {
    apikey: config.supabaseServiceRoleKey,
    // New sb_secret_ keys are not JWTs and go in apikey only; legacy service_role keys need both.
    ...isLegacyJwtKey(config.supabaseServiceRoleKey) ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` } : {},
    "content-type": "application/json",
    prefer: "return=representation"
  };
  const asUser = /* @__PURE__ */ __name((accessToken) => ({
    apikey: config.supabaseAnonKey,
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json"
  }), "asUser");
  const first = /* @__PURE__ */ __name((rows) => Array.isArray(rows) && rows.length > 0 ? rows[0] : null, "first");
  return {
    async createRequest(request) {
      await call(fetchImpl, `${rest}/octotek_auth_requests`, {
        method: "POST",
        headers: service,
        body: JSON.stringify({
          id: request.id,
          client_id: request.clientId,
          redirect_uri: request.redirectUri,
          state: request.state,
          code_challenge: request.codeChallenge,
          nonce: request.nonce,
          local_profile_id: request.localProfileId,
          expires_at: new Date(request.expiresAt).toISOString()
        })
      });
    },
    async getRequest(id) {
      const row = first(
        await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
          method: "GET",
          headers: service
        })
      );
      return row ? fromRequestRow(row) : null;
    },
    async setRequestVerifier(id, verifier) {
      await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: service,
        body: JSON.stringify({ supabase_verifier: verifier })
      });
    },
    async takeRequest(id) {
      const row = first(
        await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: service
        })
      );
      return row ? fromRequestRow(row) : null;
    },
    async createCode(code) {
      await call(fetchImpl, `${rest}/octotek_auth_codes`, {
        method: "POST",
        headers: service,
        body: JSON.stringify({
          code_hash: code.codeHash,
          client_id: code.clientId,
          redirect_uri: code.redirectUri,
          code_challenge: code.codeChallenge,
          sealed_session: code.sealedSession,
          expires_at: new Date(code.expiresAt).toISOString()
        })
      });
    },
    async takeCode(codeHash) {
      const row = first(
        await call(
          fetchImpl,
          `${rest}/octotek_auth_codes?code_hash=eq.${encodeURIComponent(codeHash)}`,
          { method: "DELETE", headers: service }
        )
      );
      return row ? fromCodeRow(row) : null;
    },
    async getSettings(accessToken, userId) {
      const row = first(
        await call(
          fetchImpl,
          `${rest}/octotek_user_settings?user_id=eq.${encodeURIComponent(userId)}&select=revision,settings,updated_at_map`,
          { method: "GET", headers: asUser(accessToken) }
        )
      );
      return row ? fromSettingsRow(row) : null;
    },
    async saveSettings(accessToken, baseRevision, values, updatedAt) {
      const result = await call(fetchImpl, `${rest}/rpc/octotek_save_settings`, {
        method: "POST",
        headers: asUser(accessToken),
        body: JSON.stringify({
          base_revision: baseRevision,
          new_settings: values,
          new_updated_at_map: updatedAt
        })
      });
      const document = fromSettingsRow(result);
      return result.status === "saved" ? { status: "saved", document } : { status: "conflict", current: document };
    },
    async listColleagues(accessToken, userId) {
      const rows = await call(
        fetchImpl,
        `${rest}/octotek_user_colleagues?user_id=eq.${encodeURIComponent(userId)}&select=sync_id,updated_at_ms,deleted,hash`,
        { method: "GET", headers: asUser(accessToken) }
      );
      return (Array.isArray(rows) ? rows : []).map((row) => {
        const { data: _data, ...summary } = fromColleagueRow(row);
        return summary;
      });
    },
    async getColleague(accessToken, userId, syncId) {
      const row = first(
        await call(
          fetchImpl,
          `${rest}/octotek_user_colleagues?user_id=eq.${encodeURIComponent(userId)}&sync_id=eq.${encodeURIComponent(syncId)}&select=sync_id,updated_at_ms,deleted,hash,data`,
          { method: "GET", headers: asUser(accessToken) }
        )
      );
      return row ? fromColleagueRow(row) : null;
    },
    async saveColleague(accessToken, colleague) {
      const result = await call(fetchImpl, `${rest}/rpc/octotek_save_colleague`, {
        method: "POST",
        headers: asUser(accessToken),
        body: JSON.stringify({
          p_sync_id: colleague.syncId,
          p_updated_at_ms: colleague.updatedAt,
          p_deleted: colleague.deleted,
          p_hash: colleague.hash,
          p_data: colleague.deleted ? null : colleague.data
        })
      });
      const record = fromColleagueRow(result);
      return result.status === "saved" ? { status: "saved", colleague: record } : { status: "stale", current: record };
    }
  };
}
__name(createSupabaseStore, "createSupabaseStore");
var ARTIFACT_SUMMARY_COLUMNS = "slug,user_id,title,original_file_name,source_content_type,byte_size,sealed_edit_token,edit_token_hash,idempotency_key,created_at,updated_at,expires_at";
function fromArtifactRow(row) {
  return {
    slug: row.slug,
    userId: row.user_id,
    title: row.title,
    originalFileName: row.original_file_name,
    sourceContentType: row.source_content_type,
    byteSize: row.byte_size,
    sealedEditToken: row.sealed_edit_token,
    editTokenHash: row.edit_token_hash,
    idempotencyKey: row.idempotency_key,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
    expiresAt: Date.parse(row.expires_at)
  };
}
__name(fromArtifactRow, "fromArtifactRow");
function createSupabaseArtifactStore(config, fetchImpl = fetch) {
  const table = `${config.supabaseUrl}/rest/v1/octotek_artifacts`;
  const headers = {
    apikey: config.supabaseServiceRoleKey,
    ...isLegacyJwtKey(config.supabaseServiceRoleKey) ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` } : {},
    "content-type": "application/json",
    prefer: "return=representation"
  };
  const rows = /* @__PURE__ */ __name(async (query, init = { method: "GET" }) => await call(fetchImpl, `${table}?${query}`, { ...init, headers }) ?? [], "rows");
  const bySlug = /* @__PURE__ */ __name((slug) => `slug=eq.${encodeURIComponent(slug)}`, "bySlug");
  return {
    async insert(artifact) {
      try {
        await call(fetchImpl, table, {
          method: "POST",
          headers: { ...headers, prefer: "return=minimal" },
          body: JSON.stringify({
            slug: artifact.slug,
            user_id: artifact.userId,
            title: artifact.title,
            original_file_name: artifact.originalFileName,
            source_content_type: artifact.sourceContentType,
            html: artifact.html,
            byte_size: artifact.byteSize,
            sealed_edit_token: artifact.sealedEditToken,
            edit_token_hash: artifact.editTokenHash,
            idempotency_key: artifact.idempotencyKey,
            created_at: new Date(artifact.createdAt).toISOString(),
            updated_at: new Date(artifact.updatedAt).toISOString(),
            expires_at: new Date(artifact.expiresAt).toISOString()
          })
        });
        return "inserted";
      } catch (error) {
        if (error instanceof UpstreamError && error.status === 409) {
          return "duplicate";
        }
        throw error;
      }
    },
    async findByIdempotencyKey(userId, key) {
      const [row] = await rows(
        `user_id=eq.${encodeURIComponent(userId)}&idempotency_key=eq.${encodeURIComponent(key)}&select=${ARTIFACT_SUMMARY_COLUMNS}`
      );
      return row ? fromArtifactRow(row) : null;
    },
    async get(slug) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS},html`);
      return row ? { ...fromArtifactRow(row), html: row.html ?? "" } : null;
    },
    async getSummary(slug) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS}`);
      return row ? fromArtifactRow(row) : null;
    },
    async update(slug, fields) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: fields.title,
          original_file_name: fields.originalFileName,
          source_content_type: fields.sourceContentType,
          html: fields.html,
          byte_size: fields.byteSize,
          updated_at: new Date(fields.updatedAt).toISOString(),
          expires_at: new Date(fields.expiresAt).toISOString()
        })
      });
      return row ? fromArtifactRow(row) : null;
    },
    async remove(slug) {
      await call(fetchImpl, `${table}?${bySlug(slug)}`, {
        method: "DELETE",
        headers: { ...headers, prefer: "return=minimal" }
      });
    },
    async list(userId, offset, limit) {
      return (await rows(
        `user_id=eq.${encodeURIComponent(userId)}&select=${ARTIFACT_SUMMARY_COLUMNS}&order=updated_at.desc,slug.asc&offset=${offset}&limit=${limit}`
      )).map(fromArtifactRow);
    }
  };
}
__name(createSupabaseArtifactStore, "createSupabaseArtifactStore");

// src/admin-supabase.ts
function createSupabaseMfa(config, fetchImpl = fetch) {
  const auth = `${config.supabaseUrl}/auth/v1`;
  const headers = /* @__PURE__ */ __name((accessToken) => ({
    apikey: config.supabaseAnonKey,
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json"
  }), "headers");
  return {
    async listFactors(accessToken) {
      const user = await call(fetchImpl, `${auth}/user`, {
        method: "GET",
        headers: headers(accessToken)
      });
      return (user?.factors ?? []).map((f) => ({ id: f.id, type: f.factor_type, status: f.status }));
    },
    async enrollTotp(accessToken) {
      const body = await call(fetchImpl, `${auth}/factors`, {
        method: "POST",
        headers: headers(accessToken),
        body: JSON.stringify({
          factor_type: "totp",
          issuer: "OctoTEK Admin",
          friendly_name: `OctoTEK Admin ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19)}`
        })
      });
      if (!body?.id || !body.totp?.qr_code || !body.totp.secret) {
        throw new UpstreamError(502, "mfa_enroll_malformed");
      }
      return { factorId: body.id, qrCode: body.totp.qr_code, secret: body.totp.secret };
    },
    async unenroll(accessToken, factorId) {
      await call(fetchImpl, `${auth}/factors/${encodeURIComponent(factorId)}`, {
        method: "DELETE",
        headers: headers(accessToken)
      });
    },
    async verifyTotp(accessToken, factorId, code) {
      const factor = encodeURIComponent(factorId);
      const challenge = await call(fetchImpl, `${auth}/factors/${factor}/challenge`, {
        method: "POST",
        headers: headers(accessToken),
        body: "{}"
      });
      if (!challenge?.id) {
        throw new UpstreamError(502, "mfa_challenge_malformed");
      }
      return toSession(
        await call(fetchImpl, `${auth}/factors/${factor}/verify`, {
          method: "POST",
          headers: headers(accessToken),
          body: JSON.stringify({ challenge_id: challenge.id, code })
        })
      );
    }
  };
}
__name(createSupabaseMfa, "createSupabaseMfa");
var fromStaff = /* @__PURE__ */ __name((row) => ({
  userId: row.user_id,
  email: row.email,
  role: row.role,
  addedAt: row.added_at
}), "fromStaff");
function createSupabaseAdminStore(config, fetchImpl = fetch) {
  const rest = `${config.supabaseUrl}/rest/v1`;
  const headers = {
    apikey: config.supabaseServiceRoleKey,
    ...isLegacyJwtKey(config.supabaseServiceRoleKey) ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` } : {},
    "content-type": "application/json"
  };
  const get = /* @__PURE__ */ __name((path) => call(fetchImpl, `${rest}/${path}`, { method: "GET", headers }), "get");
  const rpc = /* @__PURE__ */ __name((name, args) => call(fetchImpl, `${rest}/rpc/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify(args)
  }), "rpc");
  const staffWhere = /* @__PURE__ */ __name(async (filter) => {
    const rows = await get(`octotek_staff?${filter}&select=user_id,email,role,added_at`);
    return rows?.[0] ? fromStaff(rows[0]) : null;
  }, "staffWhere");
  return {
    staffByUserId: /* @__PURE__ */ __name((userId) => staffWhere(`user_id=eq.${encodeURIComponent(userId)}`), "staffByUserId"),
    // Supabase stores emails in lower case, and staff rows are copied from auth.users.
    staffByEmail: /* @__PURE__ */ __name((email) => staffWhere(`email=eq.${encodeURIComponent(email.toLowerCase())}`), "staffByEmail"),
    async listStaff() {
      const rows = await get(
        "octotek_staff?select=user_id,email,role,added_at&order=added_at.asc"
      );
      return (rows ?? []).map(fromStaff);
    },
    async overview() {
      return await rpc("octotek_admin_overview", {}) ?? {};
    },
    async users(search, limit, offset) {
      const body = await rpc("octotek_admin_users", {
        p_search: search || null,
        p_limit: limit,
        p_offset: offset
      });
      return { total: body?.total ?? 0, users: body?.users ?? [] };
    },
    async user(userId) {
      return await rpc("octotek_admin_user", { p_user_id: userId });
    },
    async audit(entry) {
      await call(fetchImpl, `${rest}/octotek_admin_audit`, {
        method: "POST",
        headers: { ...headers, prefer: "return=minimal" },
        body: JSON.stringify({
          staff_user_id: entry.staffUserId,
          staff_email: entry.staffEmail,
          action: entry.action,
          target_user_id: entry.targetUserId ?? null,
          detail: entry.detail?.slice(0, 500) ?? null
        })
      });
    },
    async recentAudit(limit) {
      const rows = await get(
        `octotek_admin_audit?select=staff_user_id,staff_email,action,target_user_id,detail,at&order=at.desc&limit=${limit}`
      );
      return (rows ?? []).map((row) => ({
        staffUserId: row.staff_user_id,
        staffEmail: row.staff_email,
        action: row.action,
        ...row.target_user_id ? { targetUserId: row.target_user_id } : {},
        ...row.detail ? { detail: row.detail } : {},
        at: row.at
      }));
    },
    async recordDevice(report) {
      await rpc("octotek_record_device", {
        p_user_id: report.userId,
        p_device_key: report.deviceKey,
        p_label: report.label ?? null,
        p_os: report.os ?? null,
        p_app_version: report.appVersion ?? null,
        p_channel: report.channel ?? null,
        p_kind: report.kind
      });
    }
  };
}
__name(createSupabaseAdminStore, "createSupabaseAdminStore");

// src/worker.ts
var cached;
function handlerFor(env) {
  if (!cached || cached.env !== env) {
    const config = readLoginConfig(env);
    cached = {
      env,
      handle: createHandler({
        config,
        auth: createSupabaseAuth(config),
        store: createSupabaseStore(config),
        artifacts: createSupabaseArtifactStore(config),
        admin: { mfa: createSupabaseMfa(config), store: createSupabaseAdminStore(config) }
      })
    };
  }
  return cached.handle;
}
__name(handlerFor, "handlerFor");
var worker_default = {
  async fetch(request, env, ctx) {
    let handle;
    try {
      handle = handlerFor(env);
    } catch (error) {
      const message = error instanceof Error ? error.message : "misconfigured";
      return new Response(JSON.stringify({ error: message }), {
        status: 500,
        headers: { "content-type": "application/json" }
      });
    }
    return handle(request, ctx ? (work) => ctx.waitUntil(work) : void 0);
  }
};
export {
  worker_default as default
};
/*! Bundled license information:

@noble/curves/utils.js:
@noble/curves/abstract/modular.js:
@noble/curves/abstract/curve.js:
@noble/curves/abstract/der.js:
@noble/curves/abstract/weierstrass.js:
@noble/curves/nist.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
//# sourceMappingURL=worker.js.map
