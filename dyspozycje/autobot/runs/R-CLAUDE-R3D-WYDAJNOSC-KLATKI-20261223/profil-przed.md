### medium (168x120, 1280x800, MSAA 1x, cienie false, batchy 673, draws 673, adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8-0ubuntu0.24.04.5 (LLVM 20.1.2)")
| faza | ms (mediana) | % |
|---|---:|---:|
| lista: mgla (apply_fog_of_war) | 10.05 | 4.2 |
| lista: teren+woda+bryly+wybrzeze | 0.75 | 0.3 |
| lista: rzeki | 4.20 | 1.7 |
| lista: dekor (las/pustynia) | 0.58 | 0.2 |
| lista: obiekty (ulepszenia/cuda/miasta/jednostki) | 3.46 | 1.4 |
| lista: chmury | 0.59 | 0.2 |
| klatka: setup/uniformy | 0.22 | 0.1 |
| klatka: kolejnosc rysowania | 0.03 | 0.0 |
| klatka: klucze siatek/upload | 2.21 | 0.9 |
| klatka: klucz sceny cieni | 0.00 | 0.0 |
| klatka: enkodowanie+submit (cienie, MSAA) | 1.52 | 0.6 |
| klatka: reszta | 0.02 | 0.0 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 218.40 | 90.2 |
| SUMA | 242.03 | 100.0 |

### high (168x120, 1280x800, MSAA 4x, cienie true, batchy 673, draws 673, adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8-0ubuntu0.24.04.5 (LLVM 20.1.2)")
| faza | ms (mediana) | % |
|---|---:|---:|
| lista: mgla (apply_fog_of_war) | 11.29 | 2.4 |
| lista: teren+woda+bryly+wybrzeze | 0.96 | 0.2 |
| lista: rzeki | 7.85 | 1.7 |
| lista: dekor (las/pustynia) | 0.78 | 0.2 |
| lista: obiekty (ulepszenia/cuda/miasta/jednostki) | 2.89 | 0.6 |
| lista: chmury | 0.78 | 0.2 |
| klatka: setup/uniformy | 0.32 | 0.1 |
| klatka: kolejnosc rysowania | 0.04 | 0.0 |
| klatka: klucze siatek/upload | 2.29 | 0.5 |
| klatka: klucz sceny cieni | 3.00 | 0.6 |
| klatka: enkodowanie+submit (cienie, MSAA) | 2.57 | 0.5 |
| klatka: reszta | 0.02 | 0.0 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 438.19 | 93.0 |
| SUMA | 470.96 | 100.0 |
