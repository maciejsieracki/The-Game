# Simulates the web mulberry32 state (gen-helpers.ts, pin 07d2fbd72): `s += 0x6d2b79f5` on a JS double,
# compared with exact 32-bit state. Prints the first call index where the double state differs.
c = 0x6d2b79f5
exact = 1548          # seed >>> 0
js = 1548.0          # JS number
k = 0
while True:
    k += 1
    exact += c
    js = js + float(c)
    if int(js) != exact:
        print('first differing call:', k)
        break
print('2^53 =', 2**53, 'threshold ~', (2**53 - 1548) / c)
