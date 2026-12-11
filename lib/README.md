# lib/ — files used by the Run buttons

| File | What it is |
|---|---|
| `javac8-*.jar` | The Java compiler (`com.sun.tools.javac`) from **OpenJDK 8** (jdk8u, `langtools`), compiled for this website. |
| `jp-launcher-*.jar` | A small launcher written for this website. It writes the program's files, gives it its keyboard input and input files, runs `main()` in a fresh class loader, waits for its threads and prints its output files. |

The number in each file name changes when the file changes, because the browser keeps old copies of these files.

## The compiler

- Source: OpenJDK jdk8u repository, `langtools/src/share/classes`, commit `059c51ca136ef88717c490f886f4f94f7ecf6a05` (https://github.com/openjdk/jdk8u).
- Licence: GNU General Public License version 2 with the Classpath Exception (see https://openjdk.org/legal/gplv2+ce.html).
- Changes made so that it compiles on a current JDK with `--release 8`:
  1. `com/sun/tools/javac/model/AnnotationProxyMaker.java` — replaced by a stub that throws `UnsupportedOperationException` (it is used only by annotation processors, which the website does not run).
  2. `com/sun/tools/javac/comp/LambdaToMethod.java` — the nested classes `TranslationContext`, `LambdaTranslationContext` and `ReferenceTranslationContext` changed from `private` to package-private.
  Nothing else was changed.

## The Java virtual machine

The programs run on **CheerpJ 5** by Leaning Technologies (https://cheerpj.com/), loaded from `https://cjrtnc.leaningtech.com/5.0/loader.js`. CheerpJ is free for educational and personal use under its own licence; it is not included in this repository.

Known differences from a desktop JDK: stack traces show `Unknown Source` instead of line numbers, some runtime exception messages (for example `/ by zero`) are shorter, and append-mode file streams are emulated by a helper class (`JpFix`) that the website adds when a program opens a `FileOutputStream` or `FileWriter`.
