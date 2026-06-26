// Los 6 problemas convertidos a C++, clasificados por tipo de algoritmo.
// Estos se insertan en la base de datos al ejecutar `npm run seed`.

export const PROBLEMS = [
  {
    nombre: 'Subsecuencia Común más Larga (LCS)',
    tipo: 'Programación Dinámica',
    teoria:
      'Dadas dos cadenas A y B, la Subsecuencia Común más Larga (LCS) es la secuencia de mayor longitud que aparece en ambas conservando el orden relativo (no necesariamente contigua). Se resuelve con programación dinámica construyendo una matriz dp donde dp[i][j] es la longitud de la LCS entre los prefijos A[0..i) y B[0..j). Si los caracteres coinciden, dp[i][j] = dp[i-1][j-1] + 1; si no, dp[i][j] = max(dp[i-1][j], dp[i][j-1]). Complejidad temporal O(m·n) y espacial O(m·n). Es la base de utilidades como "diff" y del alineamiento de secuencias en bioinformática.\n\nEntrada: dos líneas, las cadenas A y B. Salida: la longitud de la LCS.',
    video_url: null,
    codigo: `// Problema 1 — Subsecuencia Común más Larga (LCS)
// Tipo: Programación Dinámica
#include <bits/stdc++.h>
using namespace std;

int lcs(const string& A, const string& B) {
    int m = A.size(), n = B.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; ++i)
        for (int j = 1; j <= n; ++j)
            if (A[i - 1] == B[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
    return dp[m][n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string A, B;
    if (getline(cin, A) && getline(cin, B)) {
        if (!A.empty() && !B.empty()) cout << lcs(A, B) << "\\n";
    }
    return 0;
}
`,
  },
  {
    nombre: 'Subsecuencia Creciente más Larga (LIS)',
    tipo: 'Programación Dinámica',
    teoria:
      'La Subsecuencia Creciente más Larga (LIS) de un arreglo es la subsecuencia más larga cuyos elementos están estrictamente en orden creciente. La solución eficiente O(n log n) mantiene un arreglo "tails", donde tails[k] guarda el menor valor con el que puede terminar una subsecuencia creciente de longitud k+1. Para cada elemento se usa búsqueda binaria (lower_bound) para ubicar su posición: si extiende la mejor secuencia se agrega, si no, reemplaza al primer elemento mayor o igual. La longitud final de "tails" es la respuesta.\n\nEntrada: n y luego n enteros. Salida: la longitud de la LIS.',
    video_url: null,
    codigo: `// Problema 2 — Subsecuencia Creciente más Larga (LIS) O(n log n)
// Tipo: Programación Dinámica
#include <bits/stdc++.h>
using namespace std;

int lisLength(const vector<int>& arr) {
    vector<int> tails;
    for (int x : arr) {
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    return (int)tails.size();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    cout << lisLength(a) << "\\n";
    return 0;
}
`,
  },
  {
    nombre: 'Generación recursiva de líneas',
    tipo: 'Divide y Vencerás',
    teoria:
      'Este problema aplica la estrategia de divide y vencerás sobre un conjunto de puntos ordenados. El arreglo se parte recursivamente a la mitad; en cada nivel se toma la coordenada x del elemento medio y se proyectan los puntos del rango sobre esa línea vertical, generando nuevos puntos. Al combinar los resultados de ambas mitades con la operación de "agregar línea", se obtiene el conjunto completo. Finalmente se ordenan y se eliminan duplicados. Ilustra cómo el patrón dividir → resolver subproblemas → combinar produce el resultado global.\n\nEntrada: n y n pares (x, y). Salida: la cantidad de puntos únicos y la lista ordenada.',
    video_url: null,
    codigo: `// Problema 3 — Generación recursiva de líneas (Divide y Vencerás)
// Tipo: Divide y Vencerás
#include <bits/stdc++.h>
using namespace std;

struct Punto { int x, y; };

vector<Punto> pts;
vector<Punto> res;

void agregaLinea(int izq, int der, int xMed) {
    for (int i = izq; i <= der; ++i) {
        if (pts[i].x == xMed) continue;
        res.push_back({xMed, pts[i].y});
    }
}

void procesa(int izq, int der) {
    if (izq >= der) return;
    int med = (izq + der) / 2;
    int xMed = pts[med].x;
    procesa(izq, med);
    procesa(med + 1, der);
    agregaLinea(izq, der, xMed);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 1;
    pts.resize(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y;

    auto cmp = [](const Punto& p, const Punto& q) {
        if (p.x != q.x) return p.x < q.x;
        return p.y < q.y;
    };
    sort(pts.begin(), pts.end(), cmp);

    res = pts;
    procesa(0, n - 1);
    sort(res.begin(), res.end(), cmp);

    vector<Punto> unicos;
    for (size_t i = 0; i < res.size(); ++i)
        if (i == 0 || res[i].x != res[i-1].x || res[i].y != res[i-1].y)
            unicos.push_back(res[i]);

    cout << unicos.size() << "\\n";
    for (auto& p : unicos) cout << p.x << " " << p.y << "\\n";
    return 0;
}
`,
  },
  {
    nombre: 'Mezcla de colores con humo mínimo',
    tipo: 'Programación Dinámica',
    teoria:
      'Variante del clásico problema de multiplicación de cadenas de matrices. Se tienen n mezclas que deben combinarse de dos en dos hasta formar una sola; cada combinación produce "humo" igual al producto de los colores (suma de un rango módulo 100) de las dos partes. El objetivo es minimizar el humo total. Se resuelve con DP de intervalos y memoización: resolverMezclas(i, j) prueba todos los puntos de corte k y combina el costo óptimo de [i,k] y [k+1,j] más el costo de unirlos. Las sumas acumuladas permiten calcular el color de cualquier rango en O(1). Complejidad O(n^3).\n\nEntrada: n y n valores (puede haber varios casos). Salida: el humo mínimo por caso.',
    video_url: null,
    codigo: `// Problema 4 — Mezcla de colores con humo mínimo (DP de intervalos + memoización)
// Tipo: Programación Dinámica
#include <bits/stdc++.h>
using namespace std;

vector<int> sumasAcum;
vector<vector<int>> memo;

int obtenerColor(int i, int j) {
    int suma = sumasAcum[j + 1] - sumasAcum[i];
    return suma % 100;
}

int resolverMezclas(int i, int j) {
    if (i == j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    int minHumo = INT_MAX;
    for (int k = i; k < j; ++k) {
        int humoIzq = resolverMezclas(i, k);
        int humoDer = resolverMezclas(k + 1, j);
        int humoComb = obtenerColor(i, k) * obtenerColor(k + 1, j);
        minHumo = min(minHumo, humoIzq + humoDer + humoComb);
    }
    return memo[i][j] = minHumo;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    while (cin >> n) {
        sumasAcum.assign(n + 1, 0);
        for (int i = 0; i < n; ++i) {
            int v; cin >> v;
            sumasAcum[i + 1] = sumasAcum[i] + v;
        }
        memo.assign(n, vector<int>(n, -1));
        cout << resolverMezclas(0, n - 1) << "\\n";
    }
    return 0;
}
`,
  },
  {
    nombre: 'Selección de los K mayores candidatos',
    tipo: 'Ordenamiento',
    teoria:
      'Dado un conjunto de M candidatos con un valor asociado, se piden los K de mayor valor, devolviendo sus índices originales en orden ascendente. La técnica consiste en emparejar cada valor con su índice, ordenar de mayor a menor por valor, tomar los primeros K y luego reordenar esos índices. Es un uso directo de ordenamiento con comparador personalizado (O(M log M)). Muestra cómo el ordenamiento resuelve problemas de selección y ranking de forma simple y robusta.\n\nEntrada: N, M, K; luego N líneas que se ignoran y una línea con M valores. Salida: los K índices seleccionados en orden ascendente.',
    video_url: null,
    codigo: `// Problema 5 — Selección de los K mayores candidatos (Ordenamiento)
// Tipo: Ordenamiento
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int N, M, K;
    if (!(cin >> N >> M >> K)) return 0;
    // Se ignoran las N líneas siguientes (datos no usados para la selección)
    string linea;
    getline(cin, linea); // consumir resto de la primera línea
    for (int i = 0; i < N; ++i) getline(cin, linea);

    vector<pair<int,int>> candidatos(M);
    for (int i = 0; i < M; ++i) {
        int x; cin >> x;
        candidatos[i] = {x, i + 1};
    }
    sort(candidatos.begin(), candidatos.end(),
         [](const pair<int,int>& a, const pair<int,int>& b) {
             return a.first > b.first; // mayor a menor
         });

    vector<int> indices;
    for (int i = 0; i < K && i < M; ++i) indices.push_back(candidatos[i].second);
    sort(indices.begin(), indices.end());

    for (size_t i = 0; i < indices.size(); ++i)
        cout << indices[i] << (i + 1 < indices.size() ? " " : "\\n");
    return 0;
}
`,
  },
  {
    nombre: 'Cobertura mínima de un segmento',
    tipo: 'Algoritmos Voraces',
    teoria:
      'Se debe cubrir por completo el segmento [0, M] usando la menor cantidad posible de intervalos [L, R] dados. La estrategia voraz ordena los intervalos por su extremo izquierdo y, de forma iterativa, entre todos los que empiezan antes o en el punto ya cubierto, elige el que llega más lejos a la derecha. Repite hasta cubrir M o determinar que es imposible. Cada elección localmente óptima (extender lo máximo posible) conduce a la solución global óptima. Complejidad O(n log n) por el ordenamiento.\n\nEntrada: número de casos; por caso, M y pares (L, R) terminados en "0 0". Salida: cantidad de intervalos elegidos y la lista, o 0 si es imposible.',
    video_url: null,
    codigo: `// Problema 6 — Cobertura mínima de un segmento [0, M] (Algoritmo Voraz)
// Tipo: Algoritmos Voraces
#include <bits/stdc++.h>
using namespace std;

struct Segmento { int L, R; };

void resolverCaso(bool primeraVez) {
    int M;
    if (!(cin >> M)) return;
    vector<Segmento> segmentos;
    int l, r;
    while (cin >> l >> r && !(l == 0 && r == 0))
        segmentos.push_back({l, r});

    sort(segmentos.begin(), segmentos.end(), [](const Segmento& a, const Segmento& b) {
        if (a.L != b.L) return a.L < b.L;
        return a.R < b.R;
    });

    vector<Segmento> elegidos;
    int actualCubierto = 0;
    size_t idx = 0;
    bool posible = true;

    while (actualCubierto < M) {
        int maxR = actualCubierto, mejorIdx = -1;
        while (idx < segmentos.size() && segmentos[idx].L <= actualCubierto) {
            if (segmentos[idx].R > maxR) { maxR = segmentos[idx].R; mejorIdx = (int)idx; }
            ++idx;
        }
        if (mejorIdx == -1) { posible = false; break; }
        elegidos.push_back(segmentos[mejorIdx]);
        actualCubierto = maxR;
    }

    if (!primeraVez) cout << "\\n";
    if (posible) {
        cout << elegidos.size() << "\\n";
        for (auto& s : elegidos) cout << s.L << " " << s.R << "\\n";
    } else {
        cout << 0 << "\\n";
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int numCasos;
    if (cin >> numCasos)
        for (int i = 0; i < numCasos; ++i) resolverCaso(i == 0);
    return 0;
}
`,
  },
];
