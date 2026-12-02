#!/usr/bin/env bash
# Update the index for ONE added, changed or deleted document, without a full reindex.
#   ./k8s/submit-document.sh <file name or path relative to the document folder>
# Runs the indexer image in the 'submit' role as a short Job (see INDEXING-PIPELINE.md, "One document").
# An existing file is published to the pipeline (the tokenizer and writer workers must be running);
# a file that no longer exists is removed from the index. The other documents stay searchable.
set -euo pipefail

if [ $# -ne 1 ]; then
  echo "Usage: $0 <path of the document inside the document folder, e.g. enron/inbox/42.txt>" >&2
  exit 2
fi
case "$1" in /*|*..*) echo "Give a path relative to the document folder, without '..'." >&2; exit 2 ;; esac

KUBECTL="kubectl --context searchv2 -n searchv2"
JOB="submit-$(date +%s)"

$KUBECTL apply -f - <<YAML
apiVersion: batch/v1
kind: Job
metadata:
  name: $JOB
spec:
  backoffLimit: 0
  ttlSecondsAfterFinished: 600
  template:
    spec:
      automountServiceAccountToken: false
      restartPolicy: Never
      volumes:
      - name: documents
        hostPath:
          path: /data/searchv2-docs
          type: Directory
      containers:
      - name: submit
        image: searchv2-indexer:1.0.1
        imagePullPolicy: Never
        args: ["submit", "/data/docs/$1"]
        env:
        - name: SEARCH_DB_CONNECTION
          value: Host=postgresql-db.database.svc.cluster.local;Port=5432;Database=searchengine;Username=searcher;Gss Encryption Mode=Disable
        - name: SEARCH_DB_SHARD_HOSTS
          value: postgresql-db.database.svc.cluster.local,postgresql-shard-1.database.svc.cluster.local
        - name: SEARCH_DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgresql-credentials
              key: password
        - name: RABBITMQ_HOST
          value: rabbitmq.messaging.svc.cluster.local
        - name: RABBITMQ_USER
          value: searchv2
        - name: RABBITMQ_PASSWORD
          valueFrom:
            secretKeyRef:
              name: rabbitmq-credentials
              key: password
        - name: INDEXER_FOLDER
          value: /data/docs
        volumeMounts:
        - name: documents
          mountPath: /data/docs
          readOnly: true
        resources:
          requests:
            cpu: 50m
            memory: 128Mi
          limits:
            memory: 512Mi
YAML

$KUBECTL wait --for=condition=complete "job/$JOB" --timeout=120s
$KUBECTL logs "job/$JOB"
