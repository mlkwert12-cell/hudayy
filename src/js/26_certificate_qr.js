/* ============================================================
   31_certificate_qr.js — باركود (QR) احترافي بشعار المؤسسة يُولَّد تلقائياً لكل شهادة
   • مولّد QR محلي (بايت، الإصدارات 1–40) — لا يحتاج إنترنت ولا مكتبة.
   • تصحيح الأخطاء بمستوى H (30%) كي يبقى الرمز مقروءاً مع الشعار في المنتصف؛ الشعار لا يتجاوز ~5% من مساحة الرمز.
   • نمط بصري: وحدات مستديرة بلون المؤسسة (تيل داكن) + عيون تحديد مستديرة + ختم أبيض بإطار ذهبي رفيع.
   • موضعه في هامش الشهادة الجانبي (خارج منطقة النص) وبموضع مطلق؛ لا يغيّر تخطيط الشهادة ولا يزاحم أي عنصر.
   • يتحكم به المبرمج من «لوحة المبرمج ← الشهادة والباركود»: تشغيل/إيقاف، الحجم، اللون، الموضع، الشعار، العبارة.
   • الرمز يحمل رابط التطبيق + #v=<معرّف الشهادة>. عند مسحه:
       - مسجّل الدخول: يُفحص السجل المحلي.
       - غير مسجّل: يُستدعى RPC verify_certificate (SQL 33) فيعرض صحة الشهادة دون أي بيانات حساسة.
   ============================================================ */
var QR_LOGO_SMALL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAABfaUlEQVR42u2dd5wT1frGv2dm0rfv0jtIE6QqKoKAiooNG3ZR9P6w94bt2kXsFa+9oNixgwVBRbHRpPdel2V7sikzc35/TJLNwsIWUVHOcy8fcJNskplznvO+z9uElFKioKCwV0JTl0BBQRGAgoKCIgAFBQVFAAoKCooAFBQUFAEoKCgoAlBQUFAEoKCgoAhAQUFBEYCCgoIiAAUFBUUACgoKigAUFBQUASgoKCgCUFBQUASgoKCgCEBBQUERgIKCgiIABQUFRQAKCgqKABQUFBQBKCgoKAJQUFBQBKCgoKAIQEFBQRGAgoKCIgAFBQVFAAoKCooAFBQUFAEoKCgoAlBQUFAEoKCgoAhAQUFBEYCCgoIiAAUFBUUACgoKigAUFBQBKCgoKAJQUFBQBKCgoKAIQEFBQRGAgoKCIgAFBQVFAAoKCooAFBQUFAEoKCgoAlBQUFAEoKCgoAhAQUFBEYCCgoIiAAUFBUUACgoKigAUFBQUASgoKCgCUFBQUASgoKCgCEBBQUERgIKCgiIABQUFRQAKCgqKABQUFBQBKCgoKAJQUFBQBKCwGyCRWLatLoQiAIW9cfMLBLqmYUupLogiAIW9BZZtIxBsLCvkh7WL0ITAksoSUASg8O/f/NJG1zS2lpdw3Ltj6P/WPXy0+Fd0oWHalrpAigAU/s0nvy401pcUcMQ79zG7eCO6BSd9+gSvzvkWQ9MVCSgCUPg3n/zrS7Yx5L0HmRvZxl0HDGXqObeT4wowYurLPP3rpCQJSKUL7BUQUt3pfz1saaMJjSUFGxg64VGWRAq5uctg7j/sLABmblzB0A8fZYMV5N6ex3Nr/1OQUiKEUBdPEYDCnoiablti89pSognBooL1HP3OGNba5TzQ60RuOmQolrSxbYlL11lasJHjJzzM0mgR13c6jPsGnYmh6Wjx31Pb91NQBKCwJxAEEiQgwLRser90E/OC+Yzpcwo3HjIU07bQhYYQAtO2MDSddSUFHPnO/Swu2szKix6nTVZDbCkRAgRqgysNQGGP2dyWtLGlRFbzJ2qZyQ0rENjSZk3xVjp5c7nxkKHYyOTmBzA0nZht0SIzj76N26MJUeXkFwhCsQhRyyRixoiYsaROkPgs6hz5Z8JQl+CfA0s6Kv6k5XO4bMprWBURwqZZldEFSJfOcW168OKxFyU1AEMzkkk/QuxosmtCYEtJxDYdYkFiS4muadw65S1eWPAddiTm5AsI0NAwdB23bmD4PFzb4yiuOODo5GdUUASg8CchGAuzOlxMnqnTMJCVYhnYCDQKK8p5efWvRD8xGTf0cnRNx7JtpHQ2uqT601oTAiETGoPz37dMGc/o+V+TFYXm6TnYEoRwHrekRUUsxupwEYu2bqjUCpS3oAhA4c9DhtuPZmjceuDJXH3gsTs8XhwOcsoHj/LGpjm4Pn2WF469CEPTkNhxB8Jm+10qsZHxvwGyPH7umzaB0Ysms68vl4nDb6JVVoMd3mvB1rV0G387uq5OfUUACn+ZBmBLiFkWEpkU8RK6X5Y3wEenXs/Q9x7mlXUzCH0UQegCgQYINPQdF0LSbNfRbJurv3yV11f/Rmd/A744bRQtMvOwbNvRBoQTXdCFhqEZ2LYkbEbVjVEEoPBXwO/ygGVj2hYi5X/x/2PZNukeHx8Pu54T3n2Qd9fPRkZNWqfnEmQ9hXI5YbEVIR0isLHQpJ9G2r64XBa2bvD6ql/oGMjli9NuSm5+Xas85RP2g65pYKuqQkUACn/F0Q8C0lxesGxKIqFqn5YQ+9I9PiaefgsnvvcwX61fyNbIJmbzJKYIYiZOc5zTXNpQrE1jSdlWkDrd0hry9Wn/pWFmeqWFUR0ZGR6IxCgOBePEoASAfxKU4/ZPRDwuL+LKfbVPiat5uruMUSe5yHKbrCmS3P1RAT6y8YoMDNIwSMNNOnlGAx7/Zhs/rwjjJsb1x7vwZa50TglN26kr4jVc6LZAir0nDPhvCnkqAvgn7fv4iZ3u9iJNk7JIRVzV335jOtGAAjmfXxhN1LUGjyYAi6/nS279cD2G0BFCYts2aZqbhydv5M0fo0gBmm3i8pQxi/+xXH4SN/jlDptfIKiIRXB7PawvLXQWlKb9qze+ZVvJ+2D9CwqntD3p4irUDl7DBVGTCStmsHDrOlwpVXypm38+LwIWOh5CMZtmOYI+bW2+WeDivx9twoVBpu7l0W82M/4nScdmJr1a6URNENLASxar5ERW8ikgkhGCRKx/S3kxQ99/hAq34JTOB/6r76MtbYQQ6Jqe/I6p//6nrmltT9j4Ukq2BYsIxyJ1cIflTuPZ/1p/LW7yN0/P5cVjRrIpFuSodx9g/pa18Ww+E4FGmCIW8TpIgYYLISSWlPjdGg+f1YyeLSN8Pd/F/RO38MR3W3hzuk3z3AjPDG9J8xwD29Jw7AobDxmstD8jn1kINEzbRBca+eXFDHnnAWZWbOb2/Y5i1CEnJusO/m0wLRNNaNjS5sGvX6Dvg6fT7+EzePPXTxDV5FUkNv7G0nxKw+WKAGrDrB/Pn8Lqog3Y0sauoTuNHTc/BSKeErt3KNC2lNjSJmZbXNjzcJ479FzWm+Uc8e5o5uevwaUZRC2TJfZ7hK0g0jYwbQvLlmgIwjEbH5KHzmpM95ZhPp1l89q0KC3yojxxTkMau7yUh51sAMuWmNiOWCj9LLE+oMwsxNAMtpQXMfit+5kdLeC2fY/k7kFnELFi2PHswX+byW/oBiu2ruWYZ/6Pmz58mHmbljB7/WLOe20UkxdPd9Zhijtgx1Ojpyz9haVbV9dqTe+VBJDY/BJ45NtX+WT+VLQaOtNIGV/MVpSSWDm60NCE9q9vaeWU9AoMzUm/BRjZezAfH3U5ZVaEIe8/yLL8fNz6Jiq0RTQ08sg2vGRrfrLcfoQm0AWEsfAZ8NjZTejazKZxlsXT5zamaYaLIFF03fH3MwMG2fjJMrzk6Zm49SAR4xe2Bcs4+p0HmFe6mSd7n8w9g84AwKO7MISWtFL+TSb/R3MnM+iJ4Uxd+jONM/Lwu/xkegMAfDH/+/i6TN38jl7z9LQ3eW/2F86atvbMHgt/axhQiyef/HfSk6zYuoanv3+DIzocTK/m++70BNSE4Kll7zN2+QSktBnQsBe3dB5Oq0BjxymQMvl7/y1I+Nxri7fy9Oyvicai8dPJJtuXRhPNz4pIKUe+fS+D9k2jyNqGkGUkkvMs2yYUkTRIAx1B2Lbw6RoPnJ5HRcymcZpBmRkj23A7xqzh5pnJxQQ8pZjSSup/AdckZi37koWhQhoKDxvKi7jii5fjxUMawtA5uV1v+rXqvMvQ4R5/vW0LXdOJWSb//exJHpvyKl63h2x/JjEr5jzHAk0jeVglPB9NaGg6PDTlZeZtWsqaog0c22Ugh7bbf4/8rn9bObBt22wuK+CRqa/wv+lvk+XLIBSrINuXyaMn3sTRnfvjNTw7bIIp+bM4/LsrSTO8aGiUmxU08+VxW+fzGdluaPK5WjxM9o/f/PEEnHUlBRz1zgMsihVCeaQyE0cTiLCJR9MIGwJsA6IxhDSRtoaT3C9xu120bSJ4eUQzYtLClhKXpiEQRG0LKSFd93LHZ5uYPDdGLBZ1TjUpEJpECgG6G1wSr2UTs2wsj1559EkJfg/+qGTiKTcwoHWXfxwJyLiLpWs6S7es4uJ37uC7pTPIjddb2HZl4ZWu6RSWF3PZwHN4fNitSYuhoLyIp6a9yaNTXyHDm07EjOBzeXnwhOs5cb8j8Lu9igCKQiV8sfgH7vvqWRZsXUmztIbELBNdE1SYEYrD5Zzb+3iuOnQ43Zp2wKW7kovp9gUvcP+icTT0ZDmvERoRK0aZGeKohn14oMcldMvapwpp/NNP/nUlBRz97hgWRgq4tctRXNjjMCQJS8cp/9WExlerZnLFlDdJR+PmEzLp2sJHSSiGoQksG1wuaJhhpAipcZcqTpRCCArLTcrDNi5NYNqSNI+LzWUx7vqgiI0VFjcc2I+R3U7Ctm3cuquKezJtzSKGf/k8aYaHb067mT7N2/9jSCDRNQngvdlfcM2E+ykoKybLl45pmaksUYUALh1wFk+cdjtFoRKmLPuF0ZOfZ+bGRTRNb4BpmuiaTtSOsS1UzLBuR3HNwPPo3aJL8trtlS5AhjeNk7sNplfzfXloykuMn/E52YEMwrEIAZefh0+4kZO6DSbdE0gunsRpHraiiHguuhRgYmEInTxPJt/kz+SwqVdwXcczua7Tmbg1l2MNCPGPy1DbcfNv45Z9j+TeuM9dHZrntGSlZvDIp5KnJpfx2NkeuuWlU0IEAw0bSSxFKxFULQuWUpKXZtA4TcPExo+LbWaMx98rYmOhxjkDLa4d0IrGNK72/VtnNcSlG5w56VmO+/ARvjjlRno1bbvHk0DCyoqaMW797DGemvYGXt1Npi8dUzqbX9cNx7+3qupTIk4aaZ4Ax3cdRI9mnXn8u1d5+ZcJZHozkofU0yffxuk9h5DpTd+jroV+55133vl3+P6GppMXyOaEroeRX17ID6tmEfB4eWv4w5zUbTA+lxddq2xa4Zx4gslbZjC9cD5+3RuvX3OOMltKfIYbC5tJm39h8uZfaZ/WgjZpTZLRgn9KiCpRaLOupIDB74xmcbSQW7sM5r7Dzoz7nCJeuUc8WOdU962yf6F903xyMw0mzY3x9dxSerR30yTgptyKIUXNlboSiNg2fs3FplCMi1/dwvJNLkYMdHPZgFxsO5tcuibfM/VzmLZN98ataBXI5q2Vv/HB4p85qtV+NE3PSZrIe6rJv3jLSs547RrenjmJbF8GuqZjSwshNHRdpyRUhi50RySVTsJTRTRMn9bdOLrLoQgBhmaQ48/kmH0HEI5FmbrsF9y6wStn3c/Z+x+P3+2rsqb3+iiAZTvVbA8NvYFmmQ25qO8ZDNinD1ErVifFVIhESFCioZPnzmR28VKO/e46rpv9FEXRMvR4pGBPzx2QOA07lhVu5uh3H2BJeT63djmSewedmWzrnejYs/0fQ9cotEKc0SOPm47zE4rq3PDWVuZuDuPV9VrbQC5dY1VxlGve3MLaLTBioMHlAxpRaocQiJ2+v0vXiVkWI3oM4tn+51BqRhg64WHm5a/dZdry363yvzN7Eoc/M4KfVs+lQXo2NhY2FrpmYFsWW8sLObfP8fRquS/BSBhN6JUmVAqZJH6vZVvcPeQK2jdoxVm9j+PYLgOImrE9MgrwtxKArulJX/LqAedxSrcj491r9F2zpKy8+EJqxDCJ2BGMeGaWaVuk6348uofHFr/DoZMv5eP13zttsNizp+A4/TScRhwLrWL2z2jOvYPOiHfy2bWw6SMPXegU2xWc06MR+7eD/DI/T35VgIZBbdafZUv8uHnx20KW5/to38TmokMbEiIKCHTNVQN56ESsGBfvfyTntOnDGir4v8+fw7TsKhvl74RpO5pJxIxy7UcPMPyNGwlFK+Imv2PiG8IgGAliIXn8lJt54ez7yPSmYUkLoYldWreJMOAV/c/mjJ7HxK0MbY8Upf92hcy5YJJTux9Ju7wWThhlV8KdSNn8CKJ2jCbeHNoEmrE1UoymCzTNsQYkkgbeLFaFNnLaD7cz4ud72VCxFV1o8Zr6PY8IRNwKeProCzjE14wZwY2c8/HTSbFuV6doQDZFYJCmuRk9eT3Tl2q0zA7x3xMbYWNCLawfXRNUEOX6YxrQq0UFS/M93PrhRgwMdCER0lPD5rLw6C4mLPyZ99bOJjem8eRRI5IFRX/nJkgm9mgGi7as4Kj/XcgT344jy5eJoRlY8UxKQzPYFiyiXYNWTLzkea4cMNzptWjHnJ4KYteXMtEcZXDHQ+jUqE1yTe+JCUF/OwEkTrVG6Xn43b66fXgNwjJK+7SWTB30FBe2PZ6yaJAKK5IUWkzbwqd7yHQHGLdqEod8PZLXVk2Mm7LaHjcEQwjHx2yUlsXEM25icIMOvLlpDsM+eIxQLIIW7+Jr2TaWtOOZkI5o6KMhDbVmPPjNesb/aNMsx+TxcxvRLMMgbFnIWjgBtpRELZuAGx44swndmpt8s8Dgtg834hY+skVr531T3j/x31HLxNB0vlk5lzMnPUssFuPDE6+lT9N9khrOnmDyvzHzEw575jx+WTOPBhlZWNJECtsx+W2LglAx5/QZyndXjaNvm55OinU81yFJ00Ls4AZUkrjzwxbZjcn0pScLiFKJQBFAdQu/Xl/AyQrM9WTywv43MaHfA7RPa87WcLFzw4XAtp1c+FxPJkXRci786T5O/O4mFpesTrob9h5GAraUZHj8fDTsek5t2IUPty3i5PcfpTQcwtB0dE1DF1X/uISXp7+J8u4MSZeWNi+PbEL7dD8gydDd+LWagz4+zSBDd+NCo6HL4LnzWnJoB5NvFknu/jhELvsmOwFVeX9Nw60b/LphOSd/8gSWlHw49Cr6x5OC/s7krMT7h6JhrvjwPi545xYiVpQMTyCZyGNoOsFICCkkT596O6+cPZosX0bcYtD/0JrWNR3TNpmzbhHrizbvUYlqf3tDkIQ/LqD2F0ZU40bEW2Md0+Rg+ud154HFb/DUkneJSZMMIw1L2pjSxiUMcjwZTNz4Ez9tnceoLsO5stNpSZFwT0kgSpj7fpeHt0+8igs+e5bXN8ziuLcf4Lb+pyR9SiklMcvC0DU+Xzab52YsIdMDJ/RKY1W+ydxwIS5dI2ZBwANdm3tTBKvEe1Vex8X5YfJLbVy6xLLB69Y4unuAJZuK+WphiLOsZzi/+wAnkUjXk59BE4KScIhLvnyZUjvKu0MuZUj7Xn9rCDCh8huazoLNyxn57n/5ec1c8tKysG3b8edxTuWCYBHdmnbkudPu4oCW+zkWA/Hqv3oIx4nQohCCD2Z9yehJ/2Nl/jo0TXDLMZdwzREjUnI59lICkPFwVyoZ1Dlmn6IHJDZxusvPffuN5Pimh3DTnLFM2/o7We4AhnC641pAlitA1I5x3cyn+HT9DzzQ81L65O2b/Bx7QgJRggQ0TfDaCZfh/fx5nl/5E0d99pjjhCaIKhwDywaPgfBISqRk9CdlYAXj18fp1NuyocXbF7cghpMJ6NUMBFBhm0gJAd3NuB8L+GaeBdJyDMSE4Oq3EW7JW2tm8NaSnxzW8LpT/GHp+GS2xf8OPZdhXQ7+Wzd/IrFHFzrjZn7CDZ8+SGkkRIP0LEzbBmGjY2DaMYorShh+wIk8euIoJ/GnNp9bpLgB27saCHRNY3XBBm79+FE+mPUlhqbh9/iJxUxumfAoh3U6mB4tOldJQNprCECmKNq/FC1kU3gbfbI709SblzTZ9Hiaag1q2Y4CTFLgkxyU24XJg57g8SXv8tCiNyg2g2S7Alhxl0AXBg28mUzfOpcjJ1/NFZ1O5eauw/Eb3j0mgUiLn7BSSJ47diQH/96BLcESNAQ2Nj7Dw5O/TGRFtJgugYac07U/CNjAt8RECYbwYtomr35Xhjuu4Fu2JEP3sGhrOVFb0KNRgMJYGKELDA2EiHF2fx9ZXpeTNkyMpnIQAS2PT5fNYNrWlTTAyw0HHB8PyjjzA0wpaZfVkFM7H4Rl23/b5k9s4FC0ghs/f4Tnf36HNJefdLff2fxxk780VE7A5efZ0+7iPwedGr82NWz+7ZeDrCowJnoE/G/a29w3cSxbSgvI9mU61ohl4XW5KQ+X8+6MiQ4B2JK/My/o7yEAnJ7y1y94hmdWfYiOTo47jeEtjuaqtsNo4s2ttAh2ZZLv9Mdx3x+JSzO4ofNZHNesL6N+f5bP1/9IwPDhNVyYpo1pSzLcDincN+81Jm38iQd6XsoRTQ7YY6yB1GSo87sPrPLYQ9M/ZkW0mM7pDfjyjFtplpETf+5B/M6zQIQYLsb/VI5p25jYBHQXa0qiXPvWNiIRyTMjdDrkuTDj6T3SMjnroGxa+QKUU0YnTicDp+HHJb0HM/S9h5hSsJz1ZYU8cdT51QqJ+t/QGSjV5J+3aSkXT7iLn1fPIS8tO64D2Qjp5CwUBIvp1awz/zv1Lno13xfLttA0Db22uzGhGYm4taE5rsSstQu4+aNH+GbxT6R708gJZGGascqXCSeDtTBYvHeKgImT9deiRTy5YgJZrjQyXAEq7CgPLn2Lg7+/mEeWv025WZEcX1XfuL2GSOYFdM5ozcf9x/D8gaPIcgfYFi5BjyuzVtwZbuDJZGHRak6Yej1X/PoIBeHipFuxJyi3AicCEIsLVzdOfoMb53xC5/RGfHW6s/ljtoVpmwga08q+gDJbkB8pACkwJWTgYW1JhMvHbWZriaA0LLhqXD4Lt4TJwI1lAVJQWBGigCIaWkPJ4EBM2yJqmaS5vXw87HoG5bblydU/cuaHT8Tf0yJmWX9bxmWqyv/ajI8Z/MKFzN64iAZp2ViWnXQ3LWlRWFHMhQeeyjcXvxrf/E42YK2tPUHK5nf8+IpohLsnPsPgJ8/nu6W/kZeWjaFrmNtNbkqevLqxdxJAQlD5sXA+QhNoQsfCRhc6DbxZFFvl3DD/Wfp+dzGvrJmIKZ0hlra0K1N/63h6GpqejMFe0PY4fhj8HOe0GUKJGSJshZMxahObgOElYPgZu3QC/b+6iA/WTt2jeg5oQkMAo755k4eWTKGLkc3Xp99M88xcLNvGpekYmoHEJltrRR/tRprqvbCkid8tWBOMcPWbhWwqcHPJ4enccVIWhaU6148vYnFZiHQPoAsyRFN6cgWt9QFI7GQfAltK0tw+PjntJgant+btzfM4/6NniNkWuibQ/gaXyYr70eWREBdPuJP/vH87UTNGuifF5Nc1yqJBdKHz3LC7ee7UO0n3BpJJOvVgYyQCj+Fm+spZHProWdz12dMIBJkBp4BI2hJdN6omDiVchj2kjfrfZtvGZMLgrLwuprQwcIhgVcVm/u/3Bxn0/VV8vPEHXJrhnOj1TOXVUjZxC38jXj3oNt7pdw8t0hpTEC11HpcCWzgzcvLcGawP5nPmtP8y/Ie7WBfKrySiv4kIEqfrtLWLGbPga7p7G/LF6TfTLDPXcVWq9O3XkNLGQzZd5YWkaVkUlptc+fomNpQLhg+KMLyvl+O6erj+REmxLbj89XUs2xJF0zW68H+k0z4uamk7CJNpbi8TTr2Wo7LbMX7THF6aPeUvJ8lETwRdaMzZuJjDnx/Bi79NIMefga4bWJZjFRiGTkGomK6N2vPlRS9wQZ+TnTT0OvSOsLdLI7csi3R3gE/nTWHo/y5h4ZYVNMjIRmgCyzLRNB1N0ymNlGNa0iEBwR43Nu1vI4DqzS3nIpnSwqu5yXVnMrN0Caf9dgdDpt/AzKIluLZvxFjHC5pqTZzY/FCmDX6WKzqeSsgKE7TCGMRHZiPx6l6y3AHGr/ySfhNH8vLyT6sQyd+FsBlDc+mc36U/zTNzicYrzqq7nhKJ0Gx8hkFBhc6aMoObDzqEhwdcRlN5PHnW8dzS/RKeOPxoNpToLMwHt3BMVIfoRLXCpGlbpLl93N73JDRb7nRGwZ9GhvHkGl3TeHnGBAa/eCHztiyjQSALy3Yaw+i6hmWbbCsv5sIDTuGbS16hV/N9nb6GNaWbb/demtBwGy5k4r5rYBg6m8u2IaVT4Zo49Q3dIGyFKa0o57guA2mUnkM0Zu6RqcB71GAQiXQuoOa4BbZtEdA8CF1jcv5vzChcTI4rgwx3IO4a1DN5KL5ZLGmT68nk8d5Xc0Lz/oya+Qwzti0h25OOLgRWvBtOrjeT4mg5I38azSdrf+DB/S+nQ0aL+Hhs/nKfV4snN0Vtc5cZdjYSHY2VxfmUWhEMl85tfY7ljv7DKskzrnld1uNg/KIRl01+HdMyWVuylZYZuVUGiGxP4FJKTGk7SvZfeA0SKn9ZJMgNEx/ipd8+IN0VIN0bIGYlEns0SiMh0lw+nh92FyMOODl5khta7ZZ9QlcwNIPpq2Yzd+MSfB5f0gKUto0r7stblukUCQkoCBbRLq8F951wLSf3PJLe958c/117Xm+Kv+8TiR3NObduYGgGhdFSZ20KDVs4GzXbnYElbTZHCzHiFzr1W9Sn0i8RMrSkzWGNevPdkc9ye7cR2NiUxkIY6E4nXCxcmkGuJ5OJG6bTf+JIHlv4NnZ88/1d6cTJkWA7cRcSbcSOe+9BimSUfdMbcUf/YVjSqXZznB3nT8y2GNH9ME5o3YOYS+Osj59k7pbVGNrOezSK+HcHSabH/xeZ/M7mn7NpMUe89B9enDGBHH9WpcmvCXRNsLW8mO5NOjD5opcYccDJycrT2pr8zhxEJxT96NRXOeZ/I8kvLcSlG1WsAJnUGFwEoyFCsRAX9z+Dade9xam9jiYYqcA0zV0WEO2dBLAdF8RkjBxXJpMOepBzmh9JhRWlJBZ0BLiE/6sLXEKvdpvr8aSPuprmqQlEPsPDXd3/w9eHP8khed3ZGinFks6Ck8LGlBZZngBRaXLdb09w5FdXMqNgUTKd+K92C6SUyfboTsdgmcyI1IXG5rIijn3/QZaFCiFmxicEO5tAi5Nb4k/Ct/cabohZrAuXcuQ7o5m7eQ1GytyB7cXcooogaBo+w/2Xqfwv/TaBwS+NZN7mZeT5spzR58RNfsukMFTCRQefxuSRL9OtScd4XkntVP7KeL7G2qJNnPjiZdz4ycMYuobHcCdnIyTXnW4gbZutZYXs17QjH1/8P54+/Q4apucmXYdKztnzdIA9qBbACdH0yurAq71uYeJBD3J4g16UxIIE46W+QgqkqDQfLCnxGx7mFC3jnkWvErLClYlA9bEGpGMN7J/bia8HP8Ej+1+BWzcoijjdh4V0iEKPC5U/bv2dwV9eyd2/v0TYiv7lPQcSyVIuzUjW5AucqMfm8mKOfmcM8ysKuKXH0TRyp1FhRne5CTQhiEkT3ZTcdcBQtoTLOfqDMczb4pBAzDKTRGPLqt/yz/zOiVz+YKyCiz66i4s/vgtb2qR7AymJPRpl4RCG5uLFYfcy9qTbCbh9dcrlr9QVdN6f8yUDnjyXiQu/I8+fhUDDySGN72OhYQiDklAZEsmdx13Bt9eO4/COB2PZFnY8tFjllBOwp6mAe5RTIoQgaIaxpc2AvB5MPPgh3jngTnpm7UNBpISwHXFGWslKNtXQiRHjjgUv0W/Kpby3fopT6YeI96m36/T+jkjomPbXdD6D7498jiFND6YwWkrMNjFEpTWQ4QqgaYI7Z73IwC8u5rvNs/6yngMaELFMQrEI+cESNpUXs7GskLUlBfy+eTVD3hrN75F87ut5PPcddhZRy6zd75UCyxBce/DxvDXkEjZFyzn6vQeZu2UNLr2SaNy6k0bs0nX+LOs2QciGpjNvyzIOf+lCXpo5gRx/Zjx/w0ZoTiHS1mAx3Zt2ZPL/vcR5vYcmVf7aJvZY8c5AwWgFV314H2ePu56iilJyApmY0qxCcIZmYJomBaFiBrY/gMlXvsbtQy7Fa3iS2YA7Ffzkzq0O07L+8gjT3ysCiupPIU1oyfj/iU36c2zjg3l97Zc8uuwdFpWuIcPtx4MbCxMpJEJqNPBksaRsLWf/cjevrp7EzZ3OpV9eNxCizmm9ifRbS9p0zGjJx4Me5OUVn3HnnBfYGNxKjjcDaYtkMUkDbxZzC5dz7NfXckmnU7i9xwVkuAJ/WjpxxIphWza3f/s2Y6Z/RFk0gnTHO/QKAboGLp07uh3DLf1OpsKMxtuBOVbOzj6Ok3Jsg5RsLi/mjP36UWFGueDbVznszXs5tEVHYrZFfnmpI9JaNtvC5dgCdrcEkthIOoLXZ3/CDV88TFkkRJ4/K3nq65ogZtkUV5Ry0YHDePjYG/G7nNTnugh9CQvwt7XzuPz9e5i5YSG5vqykO5VcF5rTVakwVEzDtFzuO+EaLul3ZlILcaoi9dqte63yexq6ji70Kp/pr6oP+PujALvI6U+cpC5hcGGrYzm16UCeW/0xz6z8kPWhrWQaXqdjsGVhYuF3exDSw+T8GXy3dTanNBvETZ3OYt+MNkmWr+2GFEJgCD25QC5odxxHND6AW2c/y9srv8aru/HrXkxhYUpIc/mxbckj88bz1YafGb3/ZRzTvG8VQW53WEgAWd4APTOakp3tJWLHSHf5nBNZCHwuD1IX9G28D1f2GeJYMwh0NDSRKDXesT+flBKhaXg0d7K9ly0lI3oeBsClU17jw6UzQEq8hoEmdHShke720C2jEa2yGsQ3yR//ngmVPxit4MYvH+X5X98j3esn3ROokthTGg6S7vHz4qn3cF6voXVW+RMkA/DYd69xz9fPEDGj5AUyMW2zyro0hE4oGiFihhnWcwj3Hns1bXKbV0k/ruVNBCmQ0vmsHpcb0zKZvGg6G4vzGdCxD+0atEzWy+xVYcBd+eY2kkxXgBvbn8XZzQfz2PJ3eXX1JAojJWTq6WiaowkgIdPlx7Zh/Nov+WzDD1zQ9liu7nA6zXwNKomglmW/qSHDloFGjOt3Jye0OJTbZj3H8rJ15LgzQUgnZCiggTeTFWUbOfmbmzh/n2O5u/dFNPRmO5rEHxxaksiyO7RlZ2adf3+tlGxdc65fxDYJmbHk6ZLSVS0pDJqWxZKijdhUDmExbZsRPQ/j8Db74TIMDKHjc7nQhIYr7gakLv4/kglYJZd/yzIu+vhuflk3jzx/ZmUuf7wn4dbyYvo078pzJ91Bt8YdkoJbba5vYj3pms664s1c9dF9fDxvKtmBDNLcbmfzJ++/k3dSECqhfYOW3H3MlQzrcXQVAqnxQKku4mU41/CL+d9z92dPM2vNQmJWjLy0bN67+CkO7XDAX2IJ/OVdge34YvuhcB7fFMwkoPuSobh0w89FrU7AFWfwxIUVcb8zoXZnutI4slEfjmtyMGVWiLmlKwhZUXy6GyFxdFoBAd2HhcW3W2fz3tpviEqT/TLb4dM9SdW+tvFrLX5ySqBrVlvOaDuYsliIXwvmY9o2Xs2NjY0tJG7NhUd38+OW3/l47fc09uXQNbttnd+zZvPV8UztKtEAO/nzxOhwTWjM2LSCn8o3sHjDGk7qeECVz5DoQjz8k2f4vHAZpzTtxnndB8Y3lPM7snwB0t0+Am4Pbt2FSzeSKdK7S+VPbODX5nzCuR/czNqSTeT4M+N6ivMZTdukpKKckX2G8cZpD9Ais3HSf68NoVe+j+DjBVM4Y9x1zFg/n7y0rHiHZStePa1h6BrlkSCmZTKy7+m8evboZK8ASc36ghCCmGXy0vT3KK4oS1omUStKq5ym/LLqd65+9z62lheR4UkjwxegoLyIjSX5nHPQ0LjM9edaAX/pYBCJk7ziEjpjVr7FLYuep6E7G0taRG2Tpt48Zh36An7dm5w/v7PfY6f0EphW8DtjlrzJ1/m/OWap7nc2o5QIKdARRKwYpbEg+2a24toOZ3Ju66NxaUZyxnBdTq5Uk/6LDT9z86yx/L5tGTnuDKcfYaLLDDoVVoSwFeP0Vodz3wGX0DKtcdKt+Cv8vITPXxGLcvJ7D/NlySpOa9SV8SdeGf+szok78rPneGHdrxydvQ8fnno9XsNVxQxNdEwSonox64+YqwmTvyIW4YavH+G5X94j3RvAJXTHqgNcwkmrDbh9PHDkNVzQ+6QdzPjavk8oGua2L59g7I9v4dHd+FzupGsBNro0MK0YxRXlHNCiK6OPv5ZB7Q+s0/slrl0wUsHBDw1j9bYNeA0vdjzSYFoWoWiIDG+aE2GwLTShE46FaZvXgp9veR+vy/OnuwJ/WRQg0SjBo7kqF349v1gidp9I6e2f153PDnmQdw+8m55ZHSiIlhC2IhjoIJ0iHyNebLQmuJmRvz3AYVOv4PON05MRg7pU/KUmEB3d7CC+O/pZbtjvHMJWlPJYyIlUxBOIPLqHLFcab636ikM/u4hXl372l6YTJxaP3+Xhw2E3cExOO97dMp8zP3oCKR3z/dqvXuOFtb/QP60F7598DV7DlexCXFWcFcnko0Q/h5o6FddW5V+Qv5yjxl3Ms7+86+Tyo2EhEdKZZ7g1VMR+jdrz1fnPc0Hvk5zYfy1V/kT9hqHpzNqwkMOfH8ET348jw5uGx6jc/EI6WX8l0TKEJrhzyOVMveI1BrU/sE7vt73OsH1GtZQSQ9fJ8mUibYltV4YXE+fxX3Uu/yUuQKLoosKKML14PgDzy1bxzbZZBDRvjS7Arha3iIf7ADqlt+LclkfRwt+QRWVrWBPcgks3cAsDKSR2PHUzYPhYVb6Rd9Z+w4zCRbQONKFloFHSRBe1ML0SvqglbXy6h8FN+9C/cQ/mF61gack6vIYLXTjDJSSSNJeP8miYD1ZPYV7RCnrmdiTPm5UcaPpnsrzASfJx6wandDqQ2asX83HhUtZuWM/vW1bzwOLJ9PQ2YNLpN5Ph9Sf9/z/7QEiY4uPnTeScD25mZdH6FJMfdCEwpU1JuJz/7H8Kbwx7gJZZTZKFT7W5ZmZKWO6pH9/kP+/ezoaSzc772JU5G4amEbNjFFeUcXiHg3ntjNGc3vMYXLpRc2hvF9EFr8vD8z+8Q2GwGJfuqtzYEiejUKSuZw3TMslJy+Q//U5Lphn/qWvjz3YBEif/0tA6zppzL/PLVpHryiCg+yiIlaBZjiEQlSZNPbVzAWpjmpfEgjy74kPGrpzAhlABWa4AuhRJkzLRb6gkFsItdM5qfRTXdTyDDhkt6ywUprokETvGmLmv89j8t6iwI2QaTrMRKWyEraHrgsJICQ082fy353+4uPPJuzVSUJNmoAlBRSzKKRMeYdLmxSChsz+XqWf9l0ZpWUnh8M9EwhQPmxFumvw4z/72DmnuAC6hJe+PETf509x+xgy+hhG9TqyTCZ7qZq0p2si1n47h44VTyfQEMHQdy7STUQshoaiihIZpedx6xEVc0veM5Htpou79/FM/44Q5X3HZW3cRtaJomoa0ZOrJWMWd0jSdikgF7Rq05Keb38Pn9v75h8OfTQCJhX3WnLt5K38qjfRMInYM23aSSKQNQsokAfzW/znSDF+tLIBdKrzxzbQulM9jS9/htTWTKI2WkeVOR0iSTUB0IbAlFEdLyfVk8Z+2x3Flx9No5M2p88ZMfe7MbYu54bcn+HbjbLI8aRgYWHGBydB0oqajSQxpfjAPH3gVnbJaJ1N7/0xtIEECYTPKse+MYVnxJr4/+05aZzX800ko1eRfsm01F316D9PWznJUfstpeyZsJ722IFTI/o278L+ht9Ojcac6bcbUnn7jZn3CbV88weayArJ9Gc68iJTswVAkQsSMcHK3I7n/mGtok9Os3vchVbVftW09d3z2JO/NnoTPcMbcSVuyXfpk5e6X/0ICSJziUTvGQT9fyrLydXh1b7KYIuECJwigmTePRQPHOTdROkM//8h7pwqFc0tWMGbxOD5aNw1TWmQafqQAO35TDF13TMBwOW3SmnBlx9P4T7vjCRi+HUiltgRkSZsnFr7D6N9fpTQSJMuThmXFrQHpFK0UR4JkuQPc1P08ru56RnJWgS7+vEkyCRLYULqVmesWc0KX/n96A8/UzfH2/C+49quHKAqXkelOSybb6JrANC1KImVc0OskHj3qBtLc/lp/toS1KYRgVdF6bp70KB/M+5o0jx+PVunrJwTfwopi2ue15q4jL+e07kfX2xKT8dRoXXOyE5/5/g0e+volNpdsJdufiRT2dif/nkMAf7oGIOIK/IvrPqcwVuYo79Vwjo5GyHLagPXI3AeP5q40xetxARI+eoIImnhzOaX5QA7J68aG8FYWla/BtiVe3R0nAqevW5rLS6kZ4pP10/hi4y9kudPpktkmPtBBxmf3iV3qEomQoS40Dm64H8e16MfK8o3MLVqOSzOczjpY2LbEp3uI2Safrp7G9Px5dMttT1N/3k4TdnaXMOgsLElZRRnNsxrHm9z+OQst4YdHrRijpjzBzVOeQCDwuzxYKU06y6NBDGHw2JAbuXPgpbh1V61y+VNJVwjBc7+8y4j3b2XG+gXk+DIQQse2naYcRrymIGpGGXnQMF4/cwwHtOhaGdqr4+ZP9BLUhGD6ytmMeGMUz//4HpoG6Z40rO0SirZbpFXUQREPc+YE/iUaQMICqLAiHPzTpSwPbcBneLHjc+KqXBjb2VwlZpD90tpyfbvTOav5EZWTVMQfaze1fejt/fVTeXDhm8wsWkJA9+DTnU7AUjrzc3RNEIxFiMQiDGzcm1FdzuXwxvtXIaWaXJRUkxfgf4sncPfsl9laUUi2O8NZdPE6cV0IisNBAm4PN3U7j+u6ne30RfgTZxUUV5Ty+8YlDGj35ySdpG7M5YVrGfn53Xy3diZ5vmykHQ/TCtDRKQgV0aNxJ547/nZ6N3H69Glazdc41d/+fdMSbv7ycb5a9iPpbh8e3Z2cSahrGpZlU1RRSu/mnbn/6Gs4ov3BdQ4lVreeCkMl3P/V/3j+h3cwLZsMTwAL23E15M5O/h2tAE3oVETjFsCof5ELUGFFOPjnS1ke3I4AUi+GLZMnQTBWQdiO0j+3GzftcxZHNzwwufHqNECkuhsXH5Al4hOFXln5OY8ve4dlJevJdAdw665kI0ct3oSsNBZEkzontujPqP2G0y1rn5STTatxkSZOcoFgeel6bp4xlg9XTSVgePEabsx4EwsdHVOaFIfLGdC0F2MOvII+DfetYrbvTpSEy/h9wxIObbf/bieAVHP8oyVTufKLB8gPFpLldfruI0HXdUzLpKSijHO6HceTQ0Y5m6cWZngquUStGA9Pe5VHf3id8kiILG9ashhICCcPpCQcxGu4uPKQc7lx4IVOpWA9ajVSR4oDvD3zc+7+4hmWbl1Dti8jXqRkUqVqeDuxr3oykFVdgL2OAFJIQIvHmsvMECA5puFBjOpwDgdkdarTCVxbwW5bpIRnlk/g2aUT2BopItNIi3cEcvQBXQikFBRHSkk3/Axvdww3dDmbZv4GdfIbU5/3ytLPuHPW82wozyfHk+m4IZblVLchKIkE8RpurtvvbG7qMdwhpt2sDRRXlDJ349LdTgCJ72lJmzu/f5aHpr+K13Dj1T2Vo7iEY/K7dBf3H3Yll+x/Wq1P49TnTFs9i1FfPMbP6+aS5U3H0OKRBFtiaIKobVIaDjKobR/GDLmWXs32rfepn/qaRVtWcPvnT/LJ/G/wam78bl+VFOJaE0CKFbD3EIBtV38xbLmDLiClTYkVwic8nNn8cK5rdzrt05rXOVRXm4jByvINPLz4Lcav/oqQGSbTCDgfKyViYElJcbScZv48Lu1wMpd2PIUMV6DWRJBqOq4P5nPjr0/x3qrJ+DQPPsNTxRqwpEVRpIy+Dffjkb5Xc2CjrvGFuHtCdaWRcmavW8SAfXafC5AQ7NaWbOLiL+7ly5XTyfVkJq2YhMm/raKYzjlteeGEOziw2X5VrKTaCLvF4TLu/fY5nvvlPWzbJt3rT/YCdNYEFIWKaZCWy6gB/+Gyg89MJl/Vdc1IZLK+P2JGefy713h06qsUh0rJ8mciLbuyV0CVA207AtilFVCVAKbf9C5+j28vIwApq68MRMMWNkWRchq4MhjZ5gSuaHMKDTxZ9VZudxUxmFG4mNELXuPzDT8iNEG65kdKkdy8Bk68vzQWpGtWG67b92zOaXt0MjuRWrgpqZ/5rRVfcfvM/7G6dCM57rg1YFtJbaA0XI5bd3F993O5qedw3NofswYSt3xrsJCl+Ws4pG3POnXIrYnYJq34gcu+vI8NZVvJ9mQkSS3Ry7A4XMqZXYbw+FE3kuvPqpXKn3q9Plk8ldu+fooFW1aQ48tMJmQl7k1FLEqFWcHQzodx/1FX0T6vVb1De6mn/pRlP3Pr50/w29p5ZHj8uDSXUwSGrN6/r6MVoGka4ViY9nmt+eWW9zF0419GAKEN+PRdEEA1VkAqDKETtaKUWiHaeptwZbtT+b/Wx+PV3Dts4vouYgnJ3zFp4088sPB1ftwyF5/udVRrSya/lw6ErDAVZoRDGnZnVNfhDGl2cK31itRNs7liG6N+fZrxy7/Cq7nwuTyYZtwaEBqWbVEUKadvoz9uDSQW9dgfxrNy23oeHnrjH7IAUj/DvT8+z/0/vojLMPBp3iomf9CsQENw16GXcvWB59TKFE+9RhtK87ljyljenPM5hqYTcHt2CO0VhUppldWUuwdfzlndj4nfC6tKvX2tNYy4RbKpdCt3fzWW13/7EBCkuxPWhr3jBq9i0bLrx1N+lCiv3hzcytUDz+Ox026tl5vyzyGAnZpDkl11lxJxiyBsRSmLhuiV3YHr9zmDM5ofXq3a/0dPM0vajFs1iUcXvs384pVkuAJ4hIElJFJaaOhoGpRGgkgkxzXvz81dh9M7t/Z6Rerp9sGqKdzy6zMsL9tArjvTqVCzLcd0jmfHeTQP1/U4O2kN1MWsTYhzywvWMujp89hSVsAXF7/I4R0OqteCS5zem8sLuPTL+/ho6bfk+jKcMKYlEVqlyd8huxXPHftf+rXoWSuTP/W6vP77p9w5ZSzrijeT7cuovE/SSegpj4SwpeTcHsdz1+GX0Tg9r15rYXu38JXfPuTer59lzbYN5Piz4i6hVc3hVX8rwNANQtEKKiJhTjtgCM+edTfp3kB8/qv4lxHAzsKAtbQCEhdSxP3k8lgFURllYF4vbmx/JoMbHrDbIgapC7DMDDF2yQeMXfYB68sLyDT8TkqptFL0CicFOaB7Obvt0Vzf5SxapzWplZuSqAnQhEZ+RRG3/jaW15dOwq0Z+F2eZGRC13QsK24NNK5qDdTmFE885+oPR/Px3G9I8/pontWEDy94Co/LXetFl/p5v183k4u/uJflhevI9WcRi8/C0zQn36CwopSTOx7O2KNvpYE/u8ZrkRpBWLZtDaO+fpxPl36H3/DiTdVJ4i5FYaiE/Rq35/7BV3FMx/71dgtTCXDOxsXcOvExvlryI363D19KtGbnZrysEwHouoFtWxQFy+jQsDX/PfZSzjjgOP5K/CUEEDLD9P3lsh0JYGcXsxYEkDSdpLNQSqNBNKFxQpNDuLH9WfTK6vCnRAzWh/J5bNE7vLric0qj5U5qsXDi/U7EwLEaiiPlNPHmcmmnU7ms8ylkutJqtTBTH/9w9beM+vkZlpetc6wBKbFlvHGl1CmNleMWLq7rcQ6jep+XtAZ2STRxn/KVXybQMC2HbH8mv29cwoUHnYJbd9V5ozwxYzz//eEZbCkJGJVKuNNBJ4xtS27r93+M6ntBjd8/9fS1pc1Tv7zFA9NeYltFEdmeTGzbdlqbSYcISyPlGELn0j6nc+vAkaR7AsnEnLrc71RLoTwS4sGpL/HM9DcJRsNkedOd2YLC2m4z78R6hRrFQKf3pE5J2Ll/I/ufxs1HX0ROIAvbtv9QheUeSQAxaXLQz5eytHw9XsNdVQOohxuwfQplwk+WtqQ4Wkaa4ePsFkdyXfszaBNosnsiBttpDPOLV3L/vFf5aN00bEwyXAGkLZJqsIFOxDYpjQTpnNWKG7qezXn7HBuvzNu1aZr6XvkVRdz221heWzIJj6bjc3kxLSe7LGENFIbL6N+0B4/3u5ZeDTrtUvBKWABvzfycRum5+D0+luWv5pz9T0guztqY/CWRMq765kHGLficbE+6k7CVzOozKKoopUV6I549+jYGtzmoxu+cSiozNy1k1OQnmLrqVzI8gaToSbw02LRtiivKOKRVdx448hr6tuxRfz0kRR/4dOFU/vvFk8zdtIxsX0aSzJO7WLLrdVuTGxBPOY+YUcrCQQa278O9J1zDQW161Ds0uUcTQCrjj1zwEC9snkQTPZuoFavaRFLWzw2o7vXJEzhaRhNvjhMxaHsq2e70PyVi8M2mGTyw4DW+3TwLj+YhYHgcgQgbIR0VP2SFqYiF6deoBzd3O4+jmh1UK+ukijWw6ltG/fwUy0vXk+vNRNpUWgO2Yw34DC839z6P63qck6wp2F5dl/FFuqZoI89MG09JRRkj+57G/i277tKFSD2d5+Qv4f8m3cXsLYvJC2RjWSlDNyRsqyjhmDb9eHbIrTRPb7RLlT81sSZsRnlw+is8/tMbVJgRMj1pWNKMF4w5iUPFFWWku/xc3+98rul7rpMuXA9yT3UzVhdt4M6vnuHtORNxaXq8nbisJmXdrt4KkNQoBmpxkikMFdM8sxGjjhrJyH6nJ7sba3/hqf+XEkCi3npLpIgz5t7Fd4VzyTD8eHFjYTnXazdZAan/diIGEUrNEO0Dzbl6n9MY0epYPLqrXl2AqjcbRTI7763VX/PQgnH8XricNMOPV3M5lWfYjlCIpDQaRAJDWx7Kzd3Oo0dOhxqtk6rWQCG3/vosry3+DI/hxm+kWAMinjcQLuPwFvvzRL/r2TenbbUnb+KkeXvWROZuXMz9x127y02aSgzjFn7OdVMfJRgLku4KJJtnGppB2IwQMWPccOB53NX/Eqep6y5O5VSC+3b1b4ya/Di/bVpIticDXRPxik1nVFwk6jRbOXqffow+4iq6Ntqn1rrHjjF9p3DHljZjf3qbB799iU3F+WT74/kKO53ca9fZDRDCuftlkSAAZ/c+ntuPuZQW2U3+kurPv50AUv3OsB3lxfWf8fia91kV2kymEcCFUXXqTG0JoBaxVWE7QlGFFSFohdk/uxM3tj+LU5oP3G0Rg9TNGzQr+N/SD3l68fusDW4my5VWaUZKiS6c8ueSWDkB3ct57Y/h+q7n0DzQsEbrpKo1MJVRPz/tWAOe7awBdIqjpWS507mrz0Vc3PWUHV6fuOWhWJhwLEJOfOFXR0CJ15m2yU3fP8mTM8eT7g7gEgaWTPj7BiWRcvK8WTx95M0MbT+wikhY/SZ0Tv2SSDl3ffc/np/5HhJIdwWcg8EmfipCYbCEJukNuO3QkYzc/9SkK1LXPIhUE/untXO4ZdLjTFs1i3SPH0+8u/QO62lXJFCDG2AIg6gVpSQUpE+r/bjn+Ks5omP96w/+sQSQqgcA5EeKeHzN+7y0biLbzBKy9DQ0UvyteoiBO/fN4qW3aJRbThXY4Y32Z1SncxnYoOefIhRuqtjGowvH88qyzymJlpHlzkBAcsMksvyKI+U08zXkii7DuKTTyaS5/HFT2642br29NXDbr8/y6uLP8OpuJ+ae+P1CI2ablEaDnNxmEI/1v5bmaY3qbConrII1pZv4vy/v4Zu1v5Dnzca2rfg8BqdeoiBcTP9mPXnh6Dton9Nyl5sz9Tp9uuw7bp36FAvzV5DtzUCLaxqJngkVpuM6ndblKO47/ApaZTbdJbHURuQrDJUw+tsXeP6X94iaMTI9ASxkvFxX1o0AdkICmtQQmqAoVEyuP4trBo3gqoHD8RjueomU/woCqC7Guiy4njGrxvP2hm+IYZOpB5DY2PbucQMqScL5Pc4mh9JoCB2dk5ofyo0dzqZbVrvdQgTbf795RSt4YP7rfLT2eyw7LhSmxJENoROxTMpiQfbLbMuN3YdzVrujagxjpm6i91ZM5uafx7K6dAM5nsx4MpMd75uoUxgpoUWgEY/0u5aT2g6sYjbLFFV6Z0Qzee0vXPTVvawvzyfHk04sbvLrOPMCy6LlXNrrdMYMuBqPvvMoROom3FRewH+/e4Zxcz9LtmhLiHyaECChsKKEdjnNuWfQ5ZzW5ah66Tfb34+3f5/IPd88y+L8VeQEspwMQtPecT3VRAC7EAMNoROMhoiaMU7qfgR3DbmSjo3a7lGn/t9GADsT0qYXzWf08jf5suA3DE0nXfNjx3v47S4roErEAKfVdXGkjAxXGue2PIrrOp5JC3/DPyVi8M2mGYye9xrfbpyJV08RChNtwjRBMBYmYkcZ1KQ3t3Q/n4FNeu+SlFLfY2OogBunP8E7y74mYMTNWRmLRyMMKqwwEcvkki6nMLrv5fgMzy43aoJ0np7zDjd//ySaEPgMb0qIz6AsGsSreXj08Os4r8vxu/THU99r/IKJ3PHds6wqWk9uINvJo09pA1YeDWJLyfk9TuDOAZfSMJBTL1etSuFO/kr++/UzfLxwMl6XB7/hSZYJ76pDT12sAF0YWLZJUbCMfRu34Y4hV3Bqj6OSn0X7Exu8/OMIIHWxpabefrR5GmNWjufXkiX4NTd+zZdUgettBSQf37Edky4coak4Vk5TTy6X7nMSl+5zcq1j9nUVCsev/IoH549j7rblZLgDeLRK/UMTOsKGUjOIjuD0NoO5qftwOma12uVnSf35a4s/49afx5JfUUy2Jy0usko0qSM0KAiWcFDjrrxw2K10yW23g/Bn4xTShM0oV099iBfmfUi2Nw0NHRvLcaWEzrZwMd3yOvD8UbfTu1HnnRJmarbfyuL13PLtk0xYNBmfy4tP91bpBGRLSVGolO6NOjL68Ks4su3B9Tv1U0S+qBXj8R/H8ei01ygKl5PlDThdeKVdt2SeXRCAkM5swuKKMny6h0v7n8WNh19Ipi/9L23//o8kgNSFl5iaE7VjvLx+Io+vfJ9lFRvI0H24ce10Rn2drIBqbnpCH4jIqBOzz2jFtZ3OZHir+s8N2LVQGGbs4vd5cuG7bAxtJcudhi51p18goEtnHFlxpJRcbyYXdT6Zq7qcQa43c6cbItUvXlGynmt+eIzP1/5AljvgRAfi186lGRSHy8nypPH8oNs4oe2hSRJIbP4toW2cPekWpq6dSQNvtjN/UUo0HKLYFi5mWPvBPDv4FrK9GbUipufnfMDdPzxLfnkR2d50ZyyWXZkmXBoux2UYXNr7dG7t93+kuf21bgiys/f8ZsUv3D75SX5ZO3+HMuEdDoz6WAHSaTUfjsUIRoIM7tiPe4+9il7N619uvNcSQHU3cFu0hKfXfMhzaz4lP1JIlisNzdawsGtnBdTgBmz/uHO6CUJmBSErykG5Xbix09kMbda/Rp+8Pt9vfSifh+a9wevLJhK0wmQZacnW5RBvU22ZFIeDtM9owQ3dz2FEx+OT04upJnyU+vsfnfMm98x4kYgVJcMdIBafDmxgELFihK0Izw4cxYh9TyBmm7g0g9WlGznpk+tYsG0Fub5MYqaJM5FHJ2JFiZox7uh7MTf1OT++yHcM8aW6AQsLVnLTt48zafkPpLv9Tg9+M6X/n2VTHCmjb9NujD7savq17FmvUz/V0thYls/dU/7HuNmfgpSkewNVY/q2rKXFuHMC0ONJT0WhElplNePWIy/iggNP2ePN/T2eAKoTblaGNvLQircZv34yFXaELD0NKW1sUX8xcOcKrnMKamiUxUJYts3gxgdwU+dz6N+g++4RCpHJaTwAswuXcN+cV/hs3Y9oCNJd/njjUCtuXgoqYhGCsTD9Gvfgtp4XMLh5n51+llSz89ctC7js+zHM2rqY3GQqrXOa29KiPFrBe0Me4IS2AyioKOaYj67g94JljtgXzy9w6QYl4TLy/Nk8e/gtHNu2f7WmbWr7M9O2eHLmeMb89ArF4TKnG69lVg4vRqc4XEaay8/1Bw/nuoPOw6UZWNJyujDVcvNsv1ZemjmB+797kTXFG8jxZYKsnGhUNcnMroXFKKudfuSUZ4fQBAzvPZTbBl9C08yG9YpOKAKog5D2W/FixqwYz2ebpiOADFdacjLQTn23WroBO8RxEzFo6cwNcGk6pzYfxI37nsO+Ga13GxGkfr/P1/3I6Lmv8VP+PAKaF5/L4+Sgp/QMLI0nk5zS5nBu6Xk++2a32emJmTDty6IhbvzpSV6YP4FMj+PPW5aFrjul1X7Nw7RhLzH611d4efEnNPZlx09+R+wrCBaxf5N9eW3I3XTMbl1twlBqu7JZWxZxw9TH+HbtDLI86RjE3Rs7kQYboSwc4oi2BzJm0DV0b9SxXiZzqvUxe9NibvvmKb5c+iNpHj9e3VU56munWaZ1cwMMTSNqxigJB+nbqgf3HHMlA9v1+UeZ+/8oAtiZUDgx/2ceWPYG04sW4NM8+HUvloxnFNZTDKyOAJLmHgIbKI6Uku3JYESbY7mm4+k08eXtRqHQOU1jtskryz7jkXnjWVa8liyvk3CT2iVICklxxJlvMLLzSVzX7WxyPBlVWlNX64cv+JDrf3wMXRjoUjiWgHA2ZDN/Q7ZWFFYJveqaTmG4hFP2OYLnjriVTE/aDpt/+758D/36Go/89joVsXgab6IvnxToukFRRQm5vgxu6ft/XNbr9MphqXWIuKRer9JIkId+eIVnfn2bUCxMlic9mZa8a5JPsQJqEAMTJ3pxuJQGvhyuHzSCyw85OzkxaE+K6f8rCaA6odCWNq+v+5KHV77NovK1pOu+eN93cze4AVQNPSZOAF0nZsUoiYVo4cvj8g7DGNluaJ3agdVWH9gaLuaJBW/z3KIJFCcSiSSVQ0c13dEHIuV0yGrOTT3OZ0TH46vVKlItjU9Wfc/ZX96G2zAQ0mmZLmxBjJgzgyH+XV3CYFu4mPP3PYEXjri92u+XegJP3/A7N377OD9t/J1sb3oy0SlhRYRjEYJmBUP3GcTogVfSPqdlvdJgUwnoo0VTuGPKWObnL3cKd6ic+lQzyddMAI65D8FoBTHT4rRuR3HnUZfTNrfFP/7U/0cSQHUbpTQW5JnVHzJ29YdsDBeSZQRSUm/rJwZWZwUkIwZCxJuRRCiLhuiS1ZrrOp3FuW2GpLQDE/Xu3ru9T7uweBUPzHmN91d9g5SSDHcAW1ZtF1YRCxOKhRnYtDe39/4PA5r22iHyACSFvrHz3ufK7x4kx5uZ3KTCFkhhJxN8ymLlHNKkO5NOegZD06v4tqmfMWSGGfPrqzz+2xvELNPp6GvHC4PQENIZg9Y80JA7+l/C+fudUC+yTN1sKwrXcce3Y3l/wde4hEHA44uf+ttv9hoiQ7sQA3VNYNoWxcEyujfrwJ2DL+eELoc5JGRZtZ5LqAjgLyKCdRX5PLzibV5f9wXBeDNPgdgxtbgmK6AGAqhKBBAyI1RYYfrmdOOGLmdzfPN+uyVisL0+MHnDr9w3+xWmbZ6NX4/rA7Yz4krTdDSgJFKOjs5Z7Y/i1t4jaJ3etMp1ShXphnxyJVPW/0amO80hgRTRK3HJfjz9ZTrntKlSLpt66n+3fiY3TH2UmfmLyfHE22HLysKgUCRMxI5xeqcjue/Qy2mRUfex6KnXwbRNnv71bR6a/ipbg4VkezKSj9epNHcXVoAzrNRpK5buSeOyvmdy/YARpHsC/4iY/l5FANVtlDklyxizfDwfb/4B27LJdKdh25WZZvURA3f1eGLBlEaCSCkZ0uxgbux8Lgc36LpbhMLURWdLm1eXfs5Dv49jSfEasjxpuLS4PhAfWy0lFIVLaBLI4+puZ3FZl2FO/4V4mCxxrb7dMJMhH19BmjuALa0kMeo4fv+l3U7jyYE3VCGP5KkfC3PvLy/y9Oy3sWyrsiKQeMlrvCKxbWZz7u53Kad3rl8ab+rzv18zk9umPM2P6+eQ6U7HrRvJKsRdq/k1WQGVLG8IjQozSigSYkinQ7nnqCvp3qR+AqUigL+ZCL7e+htjlo3nu61z8GguAkbcTBT1FwN3tcASMlBxNIhXdzGs5WHc1OXcek0armkzFEZKeXTeeJ5f+BFF0RKy3Blgy+RGNjSDiBmjNFpOn4ZduPOAkRzd8uCkD52oOx/04UX8sml+JQlIp9+iaZv8MOxluuS0SyZBJd77u/UzueG7R5m5xTn1hdAq31cYhMwIMSvKufsex739L6OhP6dWvf+2J73E87eUb+O+H17g5dkfYtuSjER2o03ttBxZsxioC5JZiO2yW3D7ERdzTs/jkxv/nxTT32sJoLoTU0rJ+PWTeXjZ2/xeupx03Y9Xdyd91NrkBNSp9ttOpLQ6inGuJ5P/tB/KlZ2G0chX90nDNRHBouLV3DvrZSasnOK0Ljf8lao7Al3TKYsEkbbk9PZHclefkbRKb0LMMtE1jcfmjOeGH56ggS8bU5po6JRHy+nfrCdfDn0mSapGvFHHXT89x9Oz38EmfurLxPSkykYXHbNb8cDAqzi+3YA6f9/t9Y/X5n7CvdOeZ1WhE9MXQnMqBbej/np16JHEi6WE01ZM07mg98ncOmgkDdJy/rEx/b2eAFI3SmqN/nOrP+GpFe+ztmKr04NAMzDtWN3EwNossNSYsRWjJBKidVpjruw8jJEdTsSve/8wEWxv7Xyx7ifumfkyP+fPJc3wOU0zzRST3IaiSAlNAw0Z1Ws4l+x3KgLBz5vnceQnl+HRHBfBwKAgXMzdB13EzfuPwJI2Ls1g+sbfue77R/l18wJyXPFuv1Se+sFoBTY2I7oO5a6+F5Pry6qz65N6PeZsWcLt3z7DFyt+wG9UrRnYMTNP1ssNMDSNSNTpKt2/dW/uGXwZ/Vr33i0krQhgDxUKN4cLeXT527yyZiJF0XKyXQGEIN515o+7AaQEGJJCoRSE7RjlZohu2e24tvOZnN3mqMqBp39AVEp9fdSK8dyiCTwy903WlW8h253u9FeIl9gawkn/LTODHNasN48eci375e5DpzdOZk3pZrLc6VhIisIlfHvK8xzSpDu2tBkz4zXGzHiFmGmS7g443YdwegAAFIaL6ZrXjjGHXs1RrfvWeQNVacYZDfHQT6/y9My3CUYqnJi+tKoWglVHALUh8YTIlzI7oElaA24cMIKLDzw9PoQ1bu4j2JvwryaA6k7MhaWreWDpm3yw/lssTDIMv1OjX62aLKtu7JqsgGrKFBxzHIJmmHA0Qv/GPRnVdThHNd09A0+r1BcE87l/9iuMWzoR0zQdn9m2kLZM9gcojpbiN7yMPXQU6W4/wybehCktTNtmZJeTeO6wW1hXtoWLptzHF6unk+NJrywoipNJMBbCsi1GdjuFOw+5OL5Za3/qb2/uf7L0W+6YNpa5W5ZVtgOzapHMU0srQMRDe+WREJYlObPHEO447FJaZTVJEpG2F536exUB7IwIvt06mweWvsGUrTNxYZCmO9Ni5Q6x4ZrcAKqmIVd7NZ2+gEJIyqIhAI5pdgg3dx3O/nmd/3DEYPsNNW3TbG7/7TmmbZxNuiuAR7iSPrshdGK2SXG4jHsOupjT9zmSL9f9RJuMZhzT6hDmFizjtEk3saJkPTnuTGwspCXjCj8UVhTTJa8tDx16DUe2rnvJbqqivrxoHXdMG8sHiyYnG4MkT/0aozQ1EED8304XYYviijJ6N9uXuw+/jKM79Nsrzf29mgCqmJ1CJM3B9zZM5cElbzKreKmTg695nNnuyYVVdzFwJ+/sqM4pA0T8upcz2wzm+i5n0S79jw88TSU5S9r8b8EHjJ71CltChWS7M6p0C9KExtZIMfcccDG37X8hAEuK1nDEhEvYFimuUkHowqDCDBO1Y1zQ5UTu7XtpshS41qd+ymeLWjGemvkWj/z8GgWhIrJ9GfG+hrJ2G39XJJCM6QuEDUXhMrJ8aVx98Llc0/dcfC4vlm0jBHvtqb9XE0AVoTC+eCusCC+t/ownlr/HirINZBp+3Lo7pQdB/cTA6gggdY6BbUNxtJQ8TzYXdTiRKzoPI8+b9YdPp9TXri7bxC0/P8N7yyeT5vLj0l2YZgxNd4aL5IeLeOWw/zJsnyM46L3zWV60jgx3GjErhhDxHv+hYlpmNOGRQ69jaD0U/tTnTl07g9u/f4afNvxOpisNt5HIZahJa6m9FWAInVAsTCQW5bgOh3L3EZfTpWG7HSwQhb2YAKpbnFsjxTyx/D1eXPUpBZEisvQMNM15Tn3FwGp/mPJ6Q+hEbZOScJB2GU24ct/TubD9CfiNPxYxSM38Axi3ZCI3TH+C8lhFsp24pgmiVoyGvlw6Zbbi6/W/kuVOiyf2OIlB28IlnNR2EE8OuoGmgQZ1OvVTe+9vKi/gnunP8/q8z5DYpLsDSX2iVpu9JgIgXrglJYXBUjo2aM0dgy7m9K5H/2HLShHAv10f2M6HXl6+njFL3uTtdV8TtSwyE916d7VY6+AG7BiT1tDjlkjQrKBHVntu7Dac01ofHs/gq3/EwJY2Mp4pOHvrEk6edAMFkRK8mttp82U7k3aiMkrA8CeTgnR0iqIlXNfzXB445Io6kVGquS+l5MW5Exj908usLdnktCCXlRGAmt2rGn6WEPl0jZKKcjyGwcjepzGq3wXk+DP/tSm8igD+AqHw520LGL14HJM2/4whNNJ1PzY29k4V6prFwF0tZqdBKJTHwkTtKAMa9WJUt+Ec0bSyAUh9IwaJYqDfC5Zx5CeXE7Vj6JpwIgRS7JDVV1BRzBXdTuPxAdfXaROlksSvm+Zz27Snmbr2NwIuH17dU33Fpl2Pkz8Z09cJmxHKo0EOa30g9x52OX2a7xc39+s+KkwRgMIOPQg+3jCNMUvG8WvhInzCjd/wYdl2ZZup3WAFVP7tKO5COtWOwoYTWw/gxv3OpWduxx30i/qQwOtLJnLh1LvIdmekFAOR7ANQHgvRK7czU05+NulC1GbqcOJ5heFSxvz6Cs/NeZ+IFXWKjixnlkDNI7Rrt/GTMf1wKc0zGnFT3xFctP+wevUYUASgsJOt6owhFwiidoxXV03ksaXvsKR0LZmuAO7ENJk/IAZW/++ET6vH25eXkqb7OWefo7mu69m0Tq/fwNNUV+fITy7n+42zyXD7k30GnI2lE4yF+PrEsRzSpHutpg1X6b2/+Evumf4Ci4tWOVWCaMmBKDv93nVwAxItxcqiQZBwTrfjuP3QkTTPaLRXpfAqAvibhMLCaClPL3+f55Z/xOaKImf8V2ozij/oBlQ7+TjeNbg4Wk5jTw4XdT6Zy/Y9lVxPZp2FwkRTjc/W/MDJn99AlreyJFgXzvDN49scygfHPlijCZ36vgu2reD2H8by2Yrv8RoeR2hMmPu1Ks2t+eQ3NJ2oGaM0Us4Bzbpy94BLGdyufu3DFRQB/CGhcFVwIw8tGs/4NV8TshI9CBy/84+7AdttmsQGEDpRy6Q0FmKfjGZc0+VMzu9wHF7dvYN+savvARCxYxz0wfmsKNngCILxuv/icLnTKLTNoVW+787M/WCsgkdnvsGTM8dTGguS5Ym3/ZZWzaW5tbQCnApGjaJQCbn+LK47aDhXHHDmHjlqSxHAXiYUzixczOhFr/PZhh8RCDISPQhse7daAclmJCQ6ATkRg/1zO3N9t3MY1vbwHTZnTVbAldMeZuy8d8nzZWFZElOaZHvSmXX6m85GTpnnWB0JfrZyGndOf47Z+YvJ8qQlc+rrVZpbXQcmzbF+gqbTluvEDgO5e+BldMhtpUQ+RQB7llA4adNPjFn4Jj9snYNPc0Z3WzIxdHL3WQGJv4XU0HUoj4aJ2SaHNz2AG7udy6CmvWsUChMb57sNsxj00cVkuAO4dYOtsRIu6XgyYweO2mFzpZrYK4rXc+fPz/Hekq8xNIM0w5ccILJrM76mBh2V/0xMbSoKl9Ilrx13DbiUkzoeliQw/V9ep68I4B9EBIkTVyJ5fdUkHl70JguKV5HhSsOjGQ4R7DDjsJZiYI1zDJyIQUk0iKHpnNhqADf3OI+uObseeJoogHlw9us8+fvbxGyTPg268OLht9HQn5MU01Itnpht8tSct3lk5utsDRWT5cmIx/StHU2deloBQjiRiOJQGX6Xl0t6n8YNB51PljddxfQVAfwzhMLSWJBnl01g7LIPWB8qIEtPcyrcbLlb3IAdrATbEfAkTkuwTHcawzscy7XdzqJFoFElEWwXMZBSIoRga0URZbEQbTOa7fQ7fbthJrdNf4bpG+eR5U7DrRnVxPRrquDbtRhoaAbhaJigWcHglgdzz8DL6N1kXyXyKQL4ZxLButAWHln0FuNWfEFprNxp741MaV9du970delcpKNjSpOSaJCmvjwu6XIql3Y5lSx39QNPU0thE5WQqaG0jcGt3P3Li4xb/Dm2bTklxvE+hNVucKiB2HZ8nY6BbVsURUppndmU2w4ZWaWDsIrpKwL4RwuFc4uWM3rB63y8bhq2tMlw+ZFSYGPWboPXcY6B0ByhMGKalEbK6ZTdiqu7nsn5nY7Drbni8XKS7csT8fPUxqESyQsLPmL0jFdYW7qZHK/TDciKN+MUcieaRR3cAGELdN0ZDqprOufvN5Rb+15I40CeiukrAvj3EcE3m2fwwPxxfLt5Jh7DQyBZemzXbVJtLTsXJWYHhGIRKmIVHNCwCzf1PI8TW1dW9CVSi1Mtg1+2zOe2n8cydf0MAkZqCm/VzyJsdm0F7MINMDSDqBWjNFxO32Y9uLvfJQxsdYAy9xUB/LuFQoDxq77i4YVvMqdwOekuH17NhYVESrveYuAu4+jx2QFl0SCWLTmi2QHc3Ot8+jXpUUUL2BYuYfTMV3h+wQSillk1hbcal6ROVkCyTj/ROryUhr5cru8znMt7nxkfDvrH2qgrKALY4/WBhD8bMsM8v+xjnlz0LmsqNpOp+51mpdXG0WsvBu7qcacrkTNExKW5OLnNAG7uNYLO2W14c+kX3PPb8ywtXkeON5HCa+2SjITcxWfZ3hqJtyQrj1RgYTKs/WDu7HcxbbPijVBUnb4igL1RKNxcsY3HFr7NKys/pbCilCx3vAdBlRHW9XcDqhPgdE3Htm0Kw6U09eexT0ZLftoyF5dmEDC8TvuwWroktbECdOmMDC+JlNOtQXvu7ncJx7U7VIl8igD2Yn2gmjmAYxaM44PV32ISI8MIxIVCq95i4M7878Q/Dd3xw8PRCGkuP1B3YXJXBJCwOIrDZaS7/FzR60yuP2A4AZdPxfQVASg4W6WqUDgtfw6j573O5E2/4RIGaYYXy5JIYe1WKyDxc6EJhF3ZC2CXomM1VsDO3AANjYgVIWSGOaZ1P+7pdxndGrTfwQJSUASgQKJZaWXP/Q/WTuXB+eOYUbCENN2HSxgOCezOaUY76bBTMwns2g3Q0AmZFTRPb8htB/0f53Q+Rpn7igAUakUEKT0IIlaMF5d9wiPz36QwWoaBlhzjvUszvy4NTKt122tpBVRDABoa5ZEQ/Vv04s1j7iPPl6Vi+nsw1B3Z426ISI42d2kGl3U6hRNa9qM0Gtyx8q2mg1TU8ENRwwtFDb8r/jMpUl6iCaIyRsfsluT5sojaZrINuYIiAIVaQo+PD7OkTdS2EJqox2bfyeN/1AIXu/4lumZQECpBIjHUxlcEoPDHiEBDVK0m3OVmFlXvam2tALEbiCXhxgiLgMeHQKD8S0UACn8QbTOaUXmQ/oHjW/zBJ+/i9Qk3QMTJKtfrtCtTEpMiAIX67te4Wt4ls61T7itkrXzyWlkB4g8SxE7cAImTVty9YYcq30FBEYBCXW9OfPP0zu1IM38DotJCVHfL6rXHRO1fL2pPHKa0yPNl0bdJ990iNygoAth7LYB4NCDPm8URTfanPBpEq0GA26kVUI/NXOP23e6zaEKnLBLk0Ka9aJXRBFuF/hQBKOweXNLxZLyap0q27x9X9sVufaoUNoahc2WvM5X/rwhAYXcgEQ7slduJ89sfR2G0FJfmqvuOr9PJX8MD1fzIrbsoqCjlgn2HckjTHvHqPrW89ngrU2UC7vlIdPApjpbR/4uLWVW2gXTD71TtOU+o+neVf//5mYEuYVBYUUzPhp34+qRnSXP5EKquX1kACrtPCwDI8WQwrt8dpLl8hKwwBnpdf9Guf1gPMdClGRRFytgnqyXvDHmADHegymdWUASgsDtulBBY0qJXbkcmDBpDmitAaSyESzNqNvO12pLBzh4X1SwcHV3o5IeK2C93Hz4/4UlaZzSNd/VRy0q5AAp/ChKltHOLljN82l3MLVxOricjHjGw6ukGUHMH4pQafw2no1FFLMy5HY/l8QHXOe3DVJmvIgCFv44EiqPl3DJrLK8t/xzLtkl3+REIbEs6VYPJffvHyoSFEPEyZUmFFSEYqaBLbhtu2/8/nN7+SKBqe3EFRQAKfzKcGLtjmn+7eRajf3+N7zfPwsQiTQ/gEnpyD0spkSkjwGts1+3U76FpAmlJYrZJMBrGliadc9pw4b4nckHnE8hwB7ClrQQ/RQAKfwecbkI2enyzT900k1eXf843G35lU2gbCIFHGHg0D7om0KSo8lpwevNXegESW1qY0iJqxohYJpqEhr4cDm7cjdPaH8FxrfoRcPmqWCIKigAU/k5rAImQlXn3G0Nb+W7TbL7bPIvfC5eztmwT5WaIsBlzcvWlIJGiL20JUiCFxBACj+Ymy5VGq/TG9MjrRN9G+3Fw4260SGtUxQVR7bsVASjsgdoAUOVUtqTN6rKNrCnfzLLSdRSGSyiJllMUKcOSFmmGn2xPBukuHw19ObTPaEHztIY0CzTczuVwpiGrja8IQEFB4V8C5cApKCgCUFBQUASgoKCgCEBBQUERgIKCgiIABQUFRQAKCgqKABQUFBQBKCgoKAJQUFBQBKCgoKAIQEFBQRGAgoKCIgAFBQVFAAoKCooAFBQUFAEoKCgoAlBQUFAEoKCgoAhAQUFBEYCCgoIiAAUFBUUACgoKigAUFBQUASgoKCgCUFBQUASgoKCgCEBBQUERgIKCgiIABQUFRQAKCgqKABQUFBQBKCgoKAJQUFBQBKCgoKAIQEFBQRGAgoIiAHUJFBQUASgoKCgCUFBQUASgoKCgCEBBQUERgIKCgiIABQUFRQAKCgqKABQUFBQBKCgoKAJQUFBQBKCgoKAIQEFBQRGAgoKCIgAFBQVFAAoKCooAFBQUFAEoKCgoAlBQUFAEoKCgoAhAQUFBEYCCgoIiAAUFBUUACgoKigAUFBR2P/4f9bvRRqspmiwAAAAASUVORK5CYII=';
var QR = (function(){
  /* كلمات التصحيح لكل كتلة + عدد الكتل، لمستويي M وH (الإصدارات 1–40) */
  var ECC = {
    M: {id:0, cw:[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
        blk:[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]},
    H: {id:2, cw:[-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30],
        blk:[-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]}
  };
  function rawModules(v){
    var r = (16*v+128)*v+64;
    if(v>=2){ var n = Math.floor(v/7)+2; r -= (25*n-10)*n-55; if(v>=7) r -= 36; }
    return r;
  }
  function dataCw(v, E){ return Math.floor(rawModules(v)/8) - E.cw[v]*E.blk[v]; }
  var EXP = [], LOG = [];
  (function(){ var x = 1; for(var i=0;i<255;i++){ EXP[i]=x; LOG[x]=i; x<<=1; if(x&0x100) x^=0x11D; } for(i=255;i<512;i++) EXP[i]=EXP[i-255]; })();
  function gmul(a,b){ return (a===0||b===0) ? 0 : EXP[LOG[a]+LOG[b]]; }
  function rsDiv(deg){ var r=[]; for(var i=0;i<deg-1;i++) r.push(0); r.push(1); var root=1;
    for(i=0;i<deg;i++){ for(var j=0;j<r.length;j++){ r[j]=gmul(r[j],root); if(j+1<r.length) r[j]^=r[j+1]; } root=gmul(root,2); } return r; }
  function rsRem(data, div){ var res = div.map(function(){return 0;});
    data.forEach(function(b){ var f = b ^ res.shift(); res.push(0); div.forEach(function(c,i){ res[i]^=gmul(c,f); }); }); return res; }
  function utf8(s){ return Array.prototype.slice.call(unescape(encodeURIComponent(s))).map(function(c){return c.charCodeAt(0);}); }

  function encode(text, level){
    var E = ECC[level==='M' ? 'M' : 'H'];
    var bytes = utf8(text), v;
    for(v=1; v<=40; v++){
      var cc = v<10 ? 8 : 16;
      if(4+cc+bytes.length*8 <= dataCw(v,E)*8) break;
    }
    if(v>40) return null;
    var bits = [];
    function put(val,len){ for(var i=len-1;i>=0;i--) bits.push((val>>>i)&1); }
    put(4,4); put(bytes.length, v<10?8:16); bytes.forEach(function(b){ put(b,8); });
    var capBits = dataCw(v,E)*8;
    put(0, Math.min(4, capBits-bits.length));
    put(0, (8-bits.length%8)%8);
    for(var pad=0xEC; bits.length<capBits; pad^=0xEC^0x11) put(pad,8);
    var data = []; for(var i=0;i<bits.length;i+=8){ var b=0; for(var k=0;k<8;k++) b=(b<<1)|bits[i+k]; data.push(b); }
    // كتل + تصحيح
    var nb = E.blk[v], ec = E.cw[v], raw = Math.floor(rawModules(v)/8), nShort = nb - raw%nb, shortLen = Math.floor(raw/nb);
    var blocks = [], div = rsDiv(ec), pos = 0;
    for(i=0;i<nb;i++){ var dl = shortLen-ec+(i<nShort?0:1), d = data.slice(pos,pos+dl); pos+=dl; var e = rsRem(d,div); if(i<nShort) d.push(0); blocks.push(d.concat(e)); }
    var out = [];
    for(i=0;i<blocks[0].length;i++) blocks.forEach(function(bl,j){ if(i!==shortLen-ec || j>=nShort) out.push(bl[i]); });
    // مصفوفة
    var n = v*4+17, M = [], F = [];
    for(i=0;i<n;i++){ M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
    function setF(x,y,d){ M[y][x]=d; F[y][x]=true; }
    for(i=0;i<n;i++){ setF(6,i,i%2===0); setF(i,6,i%2===0); }
    [[3,3],[n-4,3],[3,n-4]].forEach(function(c){ for(var dy=-4;dy<=4;dy++) for(var dx=-4;dx<=4;dx++){ var x=c[0]+dx,y=c[1]+dy; if(x<0||y<0||x>=n||y>=n) continue; var dist=Math.max(Math.abs(dx),Math.abs(dy)); setF(x,y,dist!==2&&dist!==4); } });
    var al = []; if(v>1){ var na=Math.floor(v/7)+2, step=(v===32)?26:Math.ceil((v*4+4)/(na*2-2))*2; al=[6]; for(var p=n-7;al.length<na;p-=step) al.splice(1,0,p); }
    al.forEach(function(ax,ai){ al.forEach(function(ay,aj){ if((ai===0&&aj===0)||(ai===0&&aj===al.length-1)||(ai===al.length-1&&aj===0)) return;
      for(var dy=-2;dy<=2;dy++) for(var dx=-2;dx<=2;dx++) setF(ax+dx,ay+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1); }); });
    function fmt(mask){ var d=(E.id<<3)|mask; var r=d; for(var q=0;q<10;q++) r=(r<<1)^((r>>>9)*0x537); var bitsF=((d<<10)|r)^0x5412;
      for(var t=0;t<=5;t++) setF(8,t,((bitsF>>>t)&1)!==0); setF(8,7,((bitsF>>>6)&1)!==0); setF(8,8,((bitsF>>>7)&1)!==0); setF(7,8,((bitsF>>>8)&1)!==0);
      for(t=9;t<15;t++) setF(14-t,8,((bitsF>>>t)&1)!==0);
      for(t=0;t<8;t++) setF(n-1-t,8,((bitsF>>>t)&1)!==0); for(t=8;t<15;t++) setF(8,n-15+t,((bitsF>>>t)&1)!==0); setF(8,n-8,true); }
    fmt(0);
    if(v>=7){ var rr=v; for(i=0;i<12;i++) rr=(rr<<1)^((rr>>>11)*0x1F25); var vb=(v<<12)|rr;
      for(i=0;i<18;i++){ var bit=((vb>>>i)&1)!==0, a=n-11+i%3, bq=Math.floor(i/3); setF(a,bq,bit); setF(bq,a,bit); } }
    // وضع البيانات
    var bitsAll = []; out.forEach(function(b){ for(var k=7;k>=0;k--) bitsAll.push((b>>>k)&1); });
    var idx = 0;
    for(var right=n-1; right>=1; right-=2){ if(right===6) right=5;
      for(var vert=0; vert<n; vert++) for(var j=0;j<2;j++){ var x=right-j, up=((right+1)&2)===0, y=up?n-1-vert:vert;
        if(!F[y][x] && idx<bitsAll.length){ M[y][x]=bitsAll[idx++]===1; } } }
    function applyMask(mask){ for(var y=0;y<n;y++) for(var x=0;x<n;x++){ if(F[y][x]) continue; var inv;
      switch(mask){case 0:inv=(x+y)%2===0;break;case 1:inv=y%2===0;break;case 2:inv=x%3===0;break;case 3:inv=(x+y)%3===0;break;case 4:inv=(Math.floor(x/3)+Math.floor(y/2))%2===0;break;case 5:inv=x*y%2+x*y%3===0;break;case 6:inv=(x*y%2+x*y%3)%2===0;break;default:inv=((x+y)%2+x*y%3)%2===0;}
      if(inv) M[y][x]=!M[y][x]; } }
    function penalty(){ var s=0,x,y,run,c;
      for(var dir=0;dir<2;dir++){ for(var a=0;a<n;a++){ run=1; for(var b=1;b<n;b++){ var cur=dir?M[b][a]:M[a][b], prv=dir?M[b-1][a]:M[a][b-1]; if(cur===prv){ run++; if(run===5) s+=3; else if(run>5) s++; } else run=1; } } }
      for(y=0;y<n-1;y++) for(x=0;x<n-1;x++){ c=M[y][x]; if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1]) s+=3; }
      /* القاعدة 3: نمط يشبه عين التحديد (1:1:3:1:1) محاطاً بأربع وحدات فاتحة — كل ظهور 40 نقطة */
      var P1=[0,0,0,0,1,0,1,1,1,0,1], P2=[1,0,1,1,1,0,1,0,0,0,0];
      for(var dr=0;dr<2;dr++) for(var l=0;l<n;l++){
        var ln=[0,0,0,0]; for(var u=0;u<n;u++) ln.push((dr?M[u][l]:M[l][u])?1:0); ln.push(0,0,0,0);
        for(var w=0;w+11<=ln.length;w++){
          var m1=true,m2=true; for(var z=0;z<11;z++){ if(ln[w+z]!==P1[z]) m1=false; if(ln[w+z]!==P2[z]) m2=false; if(!m1&&!m2) break; }
          if(m1) s+=40; if(m2) s+=40;
        }
      }
      var dark=0; for(y=0;y<n;y++) for(x=0;x<n;x++) if(M[y][x]) dark++;
      s += (Math.ceil(Math.abs(dark*20-n*n*10)/(n*n))-1)*10; return s; }
    var best=0, bp=1e9;
    for(var m=0;m<8;m++){ applyMask(m); fmt(m); var pn=penalty(); if(pn<bp){bp=pn;best=m;} applyMask(m); }
    applyMask(best); fmt(best);
    return M;
  }

  /* ---------- الرسم ---------- */
  var UID = 0;
  function lum(h){ // سطوع نسبي 0..1
    var c=[1,3,5].map(function(i){ var v=parseInt(h.substr(i,2),16)/255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); });
    return .2126*c[0]+.7152*c[1]+.0722*c[2];
  }
  /* لون الوحدات: يجب أن يكون داكناً بما يكفي للمسح، وإلا يُستبدل بلون المؤسسة الافتراضي */
  function safeDark(c){ return (/^#[0-9a-fA-F]{6}$/.test(String(c||'')) && lum(c)<=.2) ? c : '#8C6D31'; }
  /*  svg(text, {px, color, logo, logoRatio, ecc, shape})
      - logo: data URL صورة (png/jpeg/webp) تُوضع في المنتصف؛ بدونه يكون الرمز عادياً.
      - shape: 'round' (افتراضي) أو 'square'. */
  function svg(text, o){
    o = o || {};
    var lg = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(o.logo||'')) ? o.logo : '';
    var M = encode(text, lg ? 'H' : (o.ecc==='M' ? 'M' : 'H')); if(!M) return '';
    var n = M.length, q = 2, px = o.px || 96, col = safeDark(o.color), s = n+q*2, id = 'q'+(++UID);
    var round = o.shape !== 'square';
    var ratio = Math.min(.26, Math.max(.14, num0(o.logoRatio, .24)));
    var rClear = lg ? (n*ratio/2 + .9) : 0, c0 = n/2;
    function inFinder(x,y){ return (x<8&&y<8) || (x>=n-8&&y<8) || (x<8&&y>=n-8); }
    function hole(x,y){ if(!lg) return false; var dx=x+.5-c0, dy=y+.5-c0; return dx*dx+dy*dy < rClear*rClear; }
    var d = '';
    for(var y=0;y<n;y++){
      var run = -1;
      for(var x=0;x<=n;x++){
        var on = x<n && M[y][x] && !inFinder(x,y) && !hole(x,y);
        if(on){ if(run<0) run=x; }
        else if(run>=0){
          var len = x-run;
          d += round ? 'M'+(run+q+.14)+' '+(y+q+.14)+'h'+(len-.28)+'v.72h-'+(len-.28)+'z'
                     : 'M'+(run+q)+' '+(y+q)+'h'+len+'v1h-'+len+'z';
          run = -1;
        }
      }
    }
    var out = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 '+s+' '+s+'" width="'+px+'" height="'+px+'" role="img" aria-label="QR">'+
      '<rect width="'+s+'" height="'+s+'" fill="#fff"/>'+
      (o.brackets===false ? '' : (function(){ var e=.42, L=4.4, B=s-e, bc='#7C8C9A';
        return '<path d="M'+e+' '+(e+L)+'V'+e+'H'+(e+L)+'M'+(B-L)+' '+e+'H'+B+'V'+(e+L)+'M'+B+' '+(B-L)+'V'+B+'H'+(B-L)+'M'+(e+L)+' '+B+'H'+e+'V'+(B-L)+'" fill="none" stroke="'+bc+'" stroke-width=".2" stroke-linecap="square"/>'; })())+
      '<path d="'+d+'" fill="'+col+'"'+(round?' stroke="'+col+'" stroke-width=".28" stroke-linejoin="round"':'')+'/>';
    // عيون التحديد: مربعة عمداً (أضمن مسحاً على كل القارئات؛ جُرّب التدوير فرفضته بعض القارئات)
    [[0,0],[n-7,0],[0,n-7]].forEach(function(p){
      var ox = p[0]+q, oy = p[1]+q;
      out += '<path d="M'+ox+' '+oy+'h7v7h-7zM'+(ox+1)+' '+(oy+1)+'v5h5v-5z" fill="'+col+'" fill-rule="evenodd"/>'+
             '<rect x="'+(ox+2)+'" y="'+(oy+2)+'" width="3" height="3" fill="'+col+'"/>';
    });
    // ختم الشعار
    if(lg){
      var cx = s/2, r = rClear - .15, ir = r - .45, isz = ir*2;
      out += '<defs><clipPath id="'+id+'"><circle cx="'+cx+'" cy="'+cx+'" r="'+ir+'"/></clipPath></defs>'+
        '<circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" fill="#fff"/>'+
        '<image href="'+lg+'" xlink:href="'+lg+'" x="'+(cx-ir)+'" y="'+(cx-ir)+'" width="'+isz+'" height="'+isz+'" preserveAspectRatio="xMidYMid meet"/>';
    }
    return out + '</svg>';
  }
  function num0(v, d){ var x = parseFloat(v); return isFinite(x) ? x : d; }
  return {encode:encode, svg:svg, safeDark:safeDark};
})();

/* ---------- إعدادات الباركود (من لوحة المبرمج: dev.certQr) ---------- */
function certQrCfg(){
  var o = (S.settings && S.settings.dev && S.settings.dev.certQr) || {};
  var sz = parseFloat(o.size);
  return {
    on: o.on !== false,
    size: (isFinite(sz) && sz >= 70 && sz <= 130) ? Math.round(sz) : 92,
    color: QR.safeDark(o.color),
    pos: o.pos === 'br' ? 'br' : 'bl',
    logo: o.logo !== false,
    caption: o.caption !== false,
    shape: o.shape === 'round' ? 'round' : 'square',
    base: /^https:\/\/[^\s"'<>#]+$/.test(String(o.base||'')) ? String(o.base) : ''
  };
}
/* شعار مركز الرمز: شعار المبرمج المصغّر إن وُجد، وإلا شعار المؤسسة المصغّر الجاهز */
function certQrLogo(){
  try{ var b = (S.settings && S.settings.dev && S.settings.dev.brand) || {}; if(b.qrLogo) return b.qrLogo; }catch(e){}
  return QR_LOGO_SMALL;
}

/* ---------- رابط التحقق ---------- */
function certVerifyUrl(c){
  var g = certQrCfg(), base = g.base ? (/(\/|\.html?)$/i.test(g.base) ? g.base : g.base + '/')
    : (location.origin && location.origin !== 'null' ? location.origin : '') + (location.pathname || '/');
  return base + '#v=' + encodeURIComponent(c.id || '');
}
function certQrHtml(c){
  if(!c || !c.id) return '';
  var g = certQrCfg(); if(!g.on) return '';
  if(typeof cxIs === 'function' && cxIs(c)) return cxQrCompact(c, g);
  var svg = QR.svg(certVerifyUrl(c), {px:g.size, color:g.color, logo:g.logo ? certQrLogo() : '', shape:g.shape});
  if(!svg) return '';
  var side = g.pos==='br' ? 'right:18px' : 'left:18px';
  return '<div class="c-qr" style="position:absolute;bottom:18px;'+side+';z-index:2;width:'+(g.size+14)+'px;box-sizing:border-box;padding:6px 6px 5px;background:#fff;border:1px solid #C8B27F;border-radius:12px;box-shadow:0 1px 5px rgba(8,128,122,.14);text-align:center;direction:rtl">'+
    '<div style="line-height:0">'+svg+'</div>'+
    (g.caption ? '<div style="font-size:8.5px;line-height:1.25;color:#4B5E67;margin-top:3px">امسح للتحقق من الشهادة</div>' : '')+
    '<div style="font-size:8.5px;line-height:1.2;color:#9C8247;font-weight:700;margin-top:1px">'+esc(certNo(c.certNo))+'</div></div>';
}
var _certMarkup_p26 = certMarkup;
certMarkup = function(c){
  var h = _certMarkup_p26.apply(this, arguments);
  try{
    var q = certQrHtml(c), k = h.lastIndexOf('</div>');
    if(q && k > 0){ h = h.slice(0,k) + q + h.slice(k); h = h.replace('<div class="cert">','<div class="cert" style="position:relative">'); }
  }catch(e){}
  return h;
};

/* ---------- التحقق عند مسح الرمز ---------- */
function certVerifyShow(res){
  var old = document.getElementById('certverify'); if(old) old.remove();
  var el = document.createElement('div'); el.id = 'certverify'; el.setAttribute('dir','rtl');
  el.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  var ok = res && res.valid;
  el.innerHTML = '<div style="background:var(--surface,#fff);color:var(--ink,#222);max-width:420px;width:100%;border-radius:16px;padding:22px;text-align:center;font-family:inherit">'+
    '<div style="font-size:42px">'+(ok?'✅':'❌')+'</div>'+
    '<h2 style="margin:6px 0">'+(ok?'شهادة صحيحة':'شهادة غير موجودة')+'</h2>'+
    (ok ? '<p style="margin:4px 0"><b>'+esc(res.name||'')+'</b></p><p style="margin:4px 0">'+esc(res.title||'')+'</p><p style="margin:4px 0;opacity:.8">'+esc(res.date||'')+' · '+esc(res.no||'')+'</p><p style="margin:4px 0;opacity:.8">'+esc(res.org||'')+'</p>'
        : '<p>لم نجد شهادة بهذا الرمز في سجلات المؤسسة.</p>')+
    '<button type="button" class="btn pri" id="certverifyx" style="margin-top:12px">إغلاق</button></div>';
  document.body.appendChild(el);
  document.getElementById('certverifyx').onclick = function(){ el.remove(); try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} };
}
function certVerifyLocal(id){
  var c = (ALL('certificates')||[]).filter(function(x){return x.id===id;})[0]; if(!c) return null;
  var isT = c.recipientType==='teacher', rec = isT ? D.tMap[c.recipientId] : D.sMap[c.recipientId];
  return {valid:true, name: rec?rec.name:'', title: c.kind||'', date: c.date, no: certNo(c.certNo), org: (S.settings||{}).institution||''};
}
/* ---------- فتح الشهادة الأصلية من الباركود (يعمل على أي جهاز عبر المتصفح، دون واجهة التطبيق) ---------- */
function certPubBar(org, canClose){
  return '<div class="pubbar" style="position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#04403F;color:#fff;padding:10px 16px;margin:0 0 12px;font-family:inherit">'+
    '<div style="font-weight:700">✅ شهادة أصلية موثّقة'+(org?' — '+esc(org):'')+'</div>'+
    '<div style="display:flex;gap:8px">'+
    '<button type="button" onclick="window.print()" style="background:#fff;color:#04403F;border:0;border-radius:8px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer">🖨 طباعة / حفظ PDF</button>'+
    (canClose ? '<button type="button" onclick="parent.postMessage(\'certpubclose\',\'*\')" style="background:transparent;color:#fff;border:1px solid #fff;border-radius:8px;padding:8px 14px;font:inherit;cursor:pointer">رجوع للتطبيق</button>' : '')+
    '</div></div><style>@media print{.pubbar{display:none!important}}</style>';
}
function certPubClose(){
  var o = document.getElementById('certpub'); if(o) o.remove();
  try{ document.documentElement.style.removeProperty('--logo-img'); }catch(e){}
  try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
}
window.addEventListener('message', function(e){
  if(e.data!=='certpubclose') return;
  var f = document.querySelector('#certpub iframe');          // لا يُقبل إلا من إطار الشهادة نفسه
  if(f && e.source === f.contentWindow) certPubClose();
});
function certPubOverlay(inner){
  var o = document.getElementById('certpub');
  if(!o){ o = document.createElement('div'); o.id = 'certpub'; o.setAttribute('dir','rtl');
    o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#EEF3F3;display:flex;flex-direction:column'; document.body.appendChild(o); }
  o.innerHTML = inner; return o;
}
/* res: {cert, rec:{name,gender}, org, certTexts, logo} — يرسم الشهادة بنفس تصميم التطبيق داخل إطار معزول */
function certPubShow(res, canClose){
  var c = res.cert || {}, oS = S.settings, oSM = D.sMap, oTM = D.tMap, html;
  var rid = c.recipientId || '_r', rec = {name: (res.rec && res.rec.name) || '—', gender: (res.rec && res.rec.gender) || ''};
  try{
    if(res.logo && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(res.logo)) document.documentElement.style.setProperty('--logo-img', 'url("'+res.logo+'")');
    S.settings = Object.assign({}, oS, {institution: res.org || (oS && oS.institution) || '', certTexts: res.certTexts || {}, dev: {brand: {logo: res.logo || '', qrLogo: res.qrLogo || '', logo2: res.logo2 || '', logo2Off: !!res.logo2Off, wm: res.wm || '', org2: (res.org2 == null ? undefined : res.org2)}, certQr: res.certQr || undefined}});
    D.sMap = Object.assign({}, oSM); D.tMap = Object.assign({}, oTM);
    if(c.recipientType==='teacher') D.tMap[rid] = rec; else D.sMap[rid] = rec;
    html = standalone(certTitle(c), '<div id="pwo"><div id="pw" dir="rtl">'+certMarkup(c)+'</div></div>', 'cert');
  } finally { S.settings = oS; D.sMap = oSM; D.tMap = oTM; }
  var fit = '<style>html{direction:ltr}body{overflow-x:hidden;margin:0!important;padding:0!important}#pwo{position:relative}#pw{width:1123px;transform-origin:0 0;position:absolute;top:0}.cert{zoom:1!important;margin:0!important}'+
    '@media print{html,body{direction:rtl;padding:0}#pwo{height:auto!important}#pw{position:static!important;transform:none!important}}</style>';
  var fitJs = '<script>(function(){function f(){var o=document.getElementById("pwo"),p=document.getElementById("pw"),w=document.documentElement.clientWidth,k=Math.min(1,(w-16)/1123);'+
    'p.style.transform="scale("+k+")";p.style.left=Math.max(0,(w-1123*k)/2)+"px";o.style.height=(800*k)+"px";}window.addEventListener("resize",f);window.addEventListener("load",f);f();})();<\/script>';
  html = html.replace('</head>', fit+'</head>').replace('<body>', '<body>'+certPubBar(res.org, canClose)).replace('</body>', fitJs+'</body>');
  var o = certPubOverlay('<iframe id="certpubf" title="الشهادة" sandbox="allow-scripts allow-modals allow-popups" style="flex:1;border:0;width:100%;background:#EEF3F3"></iframe>');
  document.getElementById('certpubf').srcdoc = html;
}
function certPubMsg(txt, bad){
  certPubOverlay('<div style="margin:auto;text-align:center;padding:24px;font-family:inherit;color:#12222A"><div style="font-size:46px">'+(bad?'❌':'⏳')+'</div><h2 style="margin:8px 0">'+esc(txt)+'</h2>'+
    (bad ? '<p style="opacity:.7">تأكد من الرابط أو من أن الشهادة لم تُحذف من سجلات المؤسسة.</p>' : '')+'</div>');
}
function certPubLocal(id){
  var c = (ALL('certificates')||[]).filter(function(x){return x.id===id;})[0]; if(!c) return null;
  var isT = c.recipientType==='teacher', r = isT ? D.tMap[c.recipientId] : D.sMap[c.recipientId];
  var b = (S.settings && S.settings.dev && S.settings.dev.brand) || {};
  return {cert:c, rec:{name:r?r.name:'—', gender:r?r.gender:''}, org:(S.settings||{}).institution||'', certTexts:(S.settings||{}).certTexts||{}, logo:b.logo||'', qrLogo:b.qrLogo||'', logo2:b.logo2||'', logo2Off:!!b.logo2Off, wm:b.wm||'', org2:b.org2, certQr:(S.settings.dev||{}).certQr};
}
var CERT_PUB_TRY = 0;
function certPubRun(){
  var m = /[#&]v=([^&]+)/.exec(location.hash||''); if(!m) return;
  var id; try{ id = decodeURIComponent(m[1]); }catch(e){ return; }
  if(!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return;
  var logged = (S.mode!=='local' && S.role && S.role!=='pending');
  certPubMsg('جارٍ فتح الشهادة…');
  var loc = null; try{ if(logged) loc = certPubLocal(id); }catch(e){}
  if(loc){ certPubShow(loc, true); return; }
  var cl = null;
  try{ cl = (typeof SB!=='undefined' && SB.client) || (window.supabase && window.supabase.createClient(SB_URL, SB_KEY)); }catch(e){}
  if(!cl){ if(++CERT_PUB_TRY < 8){ setTimeout(certPubRun, 600); return; } certPubMsg('تعذّر الاتصال بالخادم', true); return; }
  cl.rpc('get_certificate_public', {p_id:id}).then(function(r){
    if(r && !r.error && r.data && r.data.valid){ certPubShow(r.data, false); return; }
    if(r && !r.error){ certPubMsg('شهادة غير موجودة', true); return; }
    // الدالة الجديدة غير مثبّتة بعد (SQL 34) → التحقق المختصر القديم
    cl.rpc('verify_certificate', {p_id:id}).then(function(v){ certPubOverlay(''); certVerifyShow(v && !v.error ? v.data : null); }, function(){ certPubMsg('تعذّر الاتصال بالخادم', true); });
  }, function(){ certPubMsg('تعذّر الاتصال بالخادم', true); });
}
(function(){ if(/[#&]v=/.test(location.hash||'')){ if(document.body) certPubRun(); else document.addEventListener('DOMContentLoaded', certPubRun); } })();
window.addEventListener('hashchange', certPubRun);
