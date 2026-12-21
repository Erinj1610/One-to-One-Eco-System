# Stage 1: Build standalone CadParser CLI for Linux x64
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS cad_builder
WORKDIR /src
COPY cad_parser/ cad_parser/
RUN dotnet publish cad_parser/CadParser.csproj -c Release -r linux-x64 --self-contained true -p:PublishSingleFile=true -o /out

# Stage 2: Python Backend
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1

# Install Java JRE (for JasperReports engine), LibreOffice, WeasyPrint libs and fonts for PDF rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
    default-jre-headless \
    libreoffice \
    fonts-dejavu \
    fonts-liberation \
    libpango-1.0-0 \
    libpangoft2-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf-2.0-0 \
    libffi-dev \
    shared-mime-info \
    && rm -rf /var/lib/apt/lists/*

ENV JAVA_HOME=/usr/lib/jvm/default-java

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Install TT Norms fonts into Linux fontconfig and JasperReports classpath
RUN mkdir -p /usr/share/fonts/truetype/ttnorms && \
    cp /app/fonts/*.ttf /usr/share/fonts/truetype/ttnorms/ && \
    fc-cache -f -v && \
    python -c "import glob, os, shutil, pyreportjasper; base = os.path.dirname(pyreportjasper.__file__); targets = glob.glob(os.path.join(base, '**', 'jasperreports-*.jar'), recursive=True); dirs = set(os.path.dirname(t) for t in targets); [shutil.copy('/app/fonts/ttnorms-jasper-fonts.jar', d) for d in dirs]; print('Installed TT Norms JAR into:', dirs)"

# Copy compiled CadParser Linux binary from stage 1
RUN mkdir -p /app/bin
COPY --from=cad_builder /out/CadParser /app/bin/cad-parser-linux
RUN chmod +x /app/bin/cad-parser-linux

EXPOSE 8080

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
