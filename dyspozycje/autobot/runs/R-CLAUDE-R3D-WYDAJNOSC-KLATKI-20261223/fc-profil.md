### medium (168x120, 1280x800, MSAA 1x, cienie false, batchy 673, draws 673, adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8-0ubuntu0.24.04.5 (LLVM 20.1.2)")
| faza | ms (mediana) | % |
|---|---:|---:|
| lista: mgla (apply_fog_of_war) | 5.98 | 3.7 |
| lista: teren+woda+bryly+wybrzeze | 0.69 | 0.4 |
| lista: rzeki | 4.16 | 2.6 |
| lista: dekor (las/pustynia) | 0.55 | 0.3 |
| lista: obiekty (ulepszenia/cuda/miasta/jednostki) | 2.27 | 1.4 |
| lista: chmury | 0.55 | 0.3 |
| klatka: setup/uniformy | 0.23 | 0.1 |
| klatka: kolejnosc rysowania | 0.03 | 0.0 |
| klatka: klucze siatek/upload | 2.07 | 1.3 |
| klatka: klucz sceny cieni | 0.00 | 0.0 |
| klatka: enkodowanie+submit (cienie, MSAA) | 1.37 | 0.9 |
| klatka: reszta | 0.01 | 0.0 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 141.89 | 88.8 |
| SUMA | 159.81 | 100.0 |

### high (168x120, 1280x800, MSAA 4x, cienie true, batchy 673, draws 673, adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8-0ubuntu0.24.04.5 (LLVM 20.1.2)")
| faza | ms (mediana) | % |
|---|---:|---:|
| lista: mgla (apply_fog_of_war) | 7.02 | 2.8 |
| lista: teren+woda+bryly+wybrzeze | 0.80 | 0.3 |
| lista: rzeki | 4.79 | 1.9 |
| lista: dekor (las/pustynia) | 0.59 | 0.2 |
| lista: obiekty (ulepszenia/cuda/miasta/jednostki) | 2.37 | 0.9 |
| lista: chmury | 0.54 | 0.2 |
| klatka: setup/uniformy | 0.27 | 0.1 |
| klatka: kolejnosc rysowania | 0.04 | 0.0 |
| klatka: klucze siatek/upload | 2.29 | 0.9 |
| klatka: klucz sceny cieni | 2.17 | 0.9 |
| klatka: enkodowanie+submit (cienie, MSAA) | 1.89 | 0.7 |
| klatka: reszta | 0.02 | 0.0 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 230.44 | 91.0 |
| SUMA | 253.23 | 100.0 |
