# Testing Framework Documentation

## 📚 Apa itu Test Coverage?

**Test Coverage** adalah persentase kode aplikasi Anda yang **diuji oleh test otomatis**. Ini mengukur seberapa banyak kode yang "tercover" oleh test.

### 📊 Analogi Sederhana

Bayangkan aplikasi Anda seperti **rumah**:
- **Total kode** = Seluruh ruangan di rumah (kamar, dapur, kamar mandi, garasi)
- **Test coverage** = Ruangan yang sudah Anda periksa kebersihannya

Jika rumah punya 10 ruangan dan Anda baru memeriksa 7 ruangan:
- **Coverage = 70%** (7 dari 10 ruangan)
- Masih ada 3 ruangan yang **belum diperiksa** (bisa saja kotor/bermasalah!)

---

### 🎯 Mengapa Test Coverage Penting?

#### 1. **Mendeteksi Bug Lebih Awal**
```typescript
// Kode yang TIDAK di-test
function calculatePrayerTime(latitude: number, longitude: number) {
  // Bagaimana jika latitude > 90 atau < -90?
  // Bagaimana jika longitude > 180 atau < -180?
  // Tidak ada yang tahu karena tidak ada test!
  return someCalculation(latitude, longitude);
}

// Kode yang DI-TEST
function calculatePrayerTime(latitude: number, longitude: number) {
  // Test memastikan:
  // ✅ latitude valid (-90 sampai 90)
  // ✅ longitude valid (-180 sampai 180)
  // ✅ Hasil perhitungan benar
  return someCalculation(latitude, longitude);
}
```

#### 2. **Confidence Saat Refactoring**
Dengan coverage tinggi, Anda bisa mengubah kode dengan percaya diri:
- Jika ada yang rusak → **test akan gagal**
- Jika semua test pass → **kode masih berfungsi**

#### 3. **Dokumentasi Hidup**
Test menunjukkan **bagaimana kode seharusnya digunakan**:
```typescript
it('should calculate Fajr time correctly', () => {
  const result = calculatePrayerTime('fajr', { lat: -6.2, lng: 106.8 });
  expect(result).toBe('04:30');
});
// → Test ini mendokumentasikan bahwa Fajr di Jakarta jam 04:30
```

---

### 📈 Cara Membaca Coverage Report

Setelah run `npm run test:coverage`, Anda akan melihat:

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    45.2 |    62.5  |   38.9  |   45.2  |                   
 src/utils         |   78.5  |    85.0  |   72.2  |   78.5  |                   
  logger.ts        |   97.6  |    89.5  |   100   |   97.6  | 38-39             
  hijri.ts         |   77.5  |    69.5  |   100   |   77.5  | 70-87,90-104      
  storage.ts       |   45.2  |    50.0  |   33.3  |   45.2  | 15-25,30-37       
```

#### Kolom-kolom:

| Kolom | Nama | Artinya | Target Ideal |
|-------|------|---------|--------------|
| **% Stmts** | Statements | Persentase statement yang dijalankan | ≥ 80% |
| **% Branch** | Branches | Persentase cabang if/else yang di-test | ≥ 70% |
| **% Funcs** | Functions | Persentase fungsi yang dipanggil | ≥ 80% |
| **% Lines** | Lines | Persentase baris kode yang dijalankan | ≥ 80% |
| **Uncovered Line #s** | - | Nomor baris yang **TIDAK** di-test | - |

#### Contoh Interpretasi:

**logger.ts - 97.6% coverage** ✅
- Hampir semua kode di-test
- Baris 38-39 belum di-test (mungkin error handling)

**hijri.ts - 77.5% coverage** ⚠️
- 77.5% kode di-test, 22.5% belum
- Baris 70-87, 90-104 perlu di-test

**storage.ts - 45.2% coverage** ❌
- Hanya 45.2% yang di-test
- **Lebih dari separuh kode BELUM di-test!**
- Baris 15-25, 30-37 perlu di-test segera

---

### 🎯 Berapa Coverage yang Ideal?

| Coverage | Status | Rekomendasi |
|----------|--------|-------------|
| **90-100%** | ✅ Excellent | Pertahankan! |
| **80-89%** | ✅ Good | Tingkatkan sedikit lagi |
| **70-79%** | ⚠️ Acceptable | Target minimal untuk production |
| **60-69%** | ⚠️ Poor | Perlu perbaikan segera |
| **< 60%** | ❌ Critical | Risiko tinggi, butuh test urgently |

**Rekomendasi untuk proyek ini:**
- **Target minimal:** 70% coverage
- **Target ideal:** 80% coverage
- **Critical files** (utils, contexts): 90% coverage

---

### ⚠️ Peringatan: Coverage Bukan Segalanya!

**Coverage tinggi ≠ Kode berkualitas**

```typescript
// ❌ Coverage 100% tapi test tidak berguna
it('should run function', () => {
  myFunction(); // Dipanggil tapi tidak ada assertion!
});

// ✅ Coverage 100% dan test bermakna
it('should return correct value', () => {
  const result = myFunction();
  expect(result).toBe('expected value');
});
```

**Fokus pada:**
1. ✅ Test **logic yang penting** (business logic, calculations)
2. ✅ Test **edge cases** (input ekstrem, error handling)
3. ✅ Test **user flows** (komponen yang sering digunakan)
4. ❌ Jangan test hal trivial (getter/setter sederhana)

---

## 📊 Coverage Saat Ini (JWS React TV)

Berdasarkan test yang sudah ada:

```
Overall Coverage: 1.7% ❌

File                    Coverage    Status
-------------------------------------------
ClockHeader.tsx         100%        ✅ Excellent
logger.ts               97.61%      ✅ Excellent
hijri.ts                77.5%       ✅ Good
assetManager.ts         0%          ❌ Critical
storage.ts              0%          ❌ Critical
App.tsx                 0%          ❌ Critical
contexts/*.tsx          0%          ❌ Critical
components/**/*.tsx     0%          ❌ Critical
```

**Prioritas Perbaikan:**
1. ✅ **Selesai** - Test utility functions (logger, hijri)
2. 🔴 **Urgent** - Test storage.ts, assetManager.ts
3. 🔴 **Urgent** - Test contexts (PrayerTime, AppState)
4. 🟡 **Medium** - Test komponen React utama

---

## 🚀 Cara Menjalankan Test

### Run semua test (sekali)
```bash
npm run test:run
```

### Run semua test (watch mode - auto rerun saat ada perubahan)
```bash
npm run test
# atau
npm run test:watch
```

### Run dengan coverage report
```bash
npm run test:coverage
```

### Run dengan UI (visual dashboard)
```bash
npm run test:ui
```

### Run dengan verbose output
```bash
npm run test:verbose
```

### Run test spesifik
```bash
# Run test file tertentu
npm run test:run -- src/utils/__tests__/logger.test.ts

# Run test dengan pattern nama
npm run test:run -- -t "Logger"

# Run test yang gagal saja
npm run test:run -- --failed
```

---

## 📁 Struktur Folder Test

```
src/
├── test/                          # Test utilities & setup
│   ├── setup.ts                   # Global mocks & setup
│   ├── simple.test.ts             # Simple test examples
│   ├── utils.test.ts              # Utils test examples
│   └── logger.test.ts             # Logger integration test
├── utils/
│   └── __tests__/
│       ├── logger.test.ts         # Logger unit tests
│       ├── prayerSettings.test.ts # Prayer settings tests
│       └── hijri.test.ts          # Hijri date tests
├── types/
│   └── __tests__/
│       └── remote.test.ts         # Remote command type tests
└── components/
    └── Screens/
        └── Header/
            └── __tests__/
                └── ClockHeader.test.tsx  # Component test
```

---

## ✍️ Cara Menulis Test Baru

### 1. Template Dasar

Setiap file test **HARUS** memiliki header berikut:

```typescript
/// <reference types="vitest" />
import 'vitest';

describe('Nama Suite Test', () => {
  it('should do something', () => {
    expect('value').toBe('value');
  });
});
```

### 2. ⚠️ PENTING - Jangan Lakukan Ini!

**JANGAN** import `{ describe, it, expect }` dari 'vitest':

```typescript
// ❌ SALAH - Test tidak akan berjalan!
import { describe, it, expect } from 'vitest';
```

**LAKUKAN** ini sebagai gantinya:

```typescript
// ✅ BENAR - Gunakan globals
/// <reference types="vitest" />
import 'vitest';
```

### 3. Contoh Test Lengkap

```typescript
/// <reference types="vitest" />
import 'vitest';
import { myFunction } from '../myModule';

describe('myFunction', () => {
  beforeEach(() => {
    // Setup sebelum setiap test
  });

  it('should return correct value', () => {
    const result = myFunction('input');
    expect(result).toBe('expected');
  });

  it('should handle edge case', () => {
    expect(() => myFunction(null)).toThrow();
  });

  describe('nested describe', () => {
    it('should work in nested', () => {
      expect(true).toBe(true);
    });
  });
});
```

---

## 🔧 Konfigurasi

### vitest.config.ts

```typescript
/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',  // Simulasi browser untuk React
    globals: true,         // Gunakan globals (describe, it, expect)
    css: false,
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude: [
      'node_modules',
      'dist',
      '.idea',
      '.git',
      '.cache',
      'src-tauri',
    ],
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
```

### src/test/setup.ts

File ini dijalankan sebelum setiap test file. Berisi:
- Mock untuk browser APIs (ResizeObserver, matchMedia, dll)
- Mock localStorage
- Mock window.location
- Import `@testing-library/jest-dom` untuk matchers tambahan

---

## 📚 Available Matchers

### Basic Matchers (dari Vitest)
```typescript
expect(value).toBe(expected)
expect(value).toEqual(expected)
expect(value).toBeTruthy()
expect(value).toBeFalsy()
expect(value).toBeNull()
expect(value).toBeUndefined()
expect(value).toContain(item)
expect(value).toHaveLength(number)
expect(value).toThrow()
expect(value).toHaveProperty('key')
```

### DOM Matchers (dari @testing-library/jest-dom)
```typescript
expect(element).toBeInTheDocument()
expect(element).toHaveTextContent('text')
expect(element).toHaveClass('class-name')
expect(element).toHaveAttribute('attr', 'value')
expect(element).toBeVisible()
expect(element).toBeDisabled()
expect(element).toBeEnabled()
```

---

## 🧪 Testing Patterns

### 1. Unit Test (Pure Function)
```typescript
/// <reference types="vitest" />
import 'vitest';
import { add } from '../math';

describe('add', () => {
  it('should add two numbers', () => {
    expect(add(1, 2)).toBe(3);
  });
});
```

### 2. Component Test (React)
```typescript
/// <reference types="vitest" />
import 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import MyComponent from '../MyComponent';

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent title="Hello" />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
```

### 3. Test dengan Mock
```typescript
/// <reference types="vitest" />
import 'vitest';
import { fetchData } from '../api';

vi.mock('../api', () => ({
  fetchData: vi.fn(() => Promise.resolve({ data: 'mocked' })),
}));

describe('fetchData', () => {
  it('should fetch data', async () => {
    const result = await fetchData();
    expect(result.data).toBe('mocked');
  });
});
```

---

## 🎯 Best Practices

1. **Gunakan `import 'vitest'`** untuk mengaktifkan globals
2. **Jangan gunakan `import { describe, it, expect }`** dari 'vitest'
3. **Beri nama test yang deskriptif** - `it('should do something')`
4. **Gunakan `beforeEach`** untuk setup yang berulang
5. **Test satu hal per test** - jangan terlalu banyak assertions
6. **Gunakan describe** untuk grouping yang logis
7. **Mock external dependencies** (API, database, dll)

---

## 🐛 Troubleshooting

### Test tidak terdeteksi ("No test suite found")

**Penyebab:** Import eksplisit dari 'vitest'

**Solusi:**
```typescript
// ❌ SALAH
import { describe, it, expect } from 'vitest';

// ✅ BENAR
/// <reference types="vitest" />
import 'vitest';
```

### Import tidak ditemukan

**Penyebab:** Path import salah

**Solusi:** Periksa path relatif:
```typescript
// Dari src/utils/__tests__/test.ts
import { myFunc } from '../myModule';  // ✅ Benar
import { myFunc } from '../../utils/myModule';  // ❌ Salah
```

### Test gagal karena browser API tidak ada

**Solusi:** Mock di `src/test/setup.ts`:
```typescript
Object.defineProperty(global, 'matchMedia', {
  value: vi.fn(),
  writable: true,
});
```

---

## 📖 Referensi

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Vitest Matchers](https://vitest.dev/api/expect.html)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)

---

*Dokumentasi ini dibuat untuk membantu developer menulis dan menjalankan test di proyek JWS React TV.*
