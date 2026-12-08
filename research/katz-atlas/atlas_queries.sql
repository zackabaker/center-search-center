-- Run with: sqlite3 katz.sqlite < atlas_queries.sql
-- Phrase concordance: whole source passage and live reader link for every hit.
SELECT p.title,p.date_text,p.url,snippet(paragraph_fts,0,'[',']',' … ',24) AS context
FROM paragraph_fts JOIN passage p ON p.id=paragraph_fts.rowid
WHERE paragraph_fts MATCH '"originary scene"'
ORDER BY bm25(paragraph_fts),p.slug,p.body_index LIMIT 6;

-- Frequency by year and publication, including years with zero occurrences.
SELECT d.year,d.source,count(*) AS posts_in_corpus,count(m.document_id) AS posts_with_deferral,
       sum(coalesce(m.mentions,0)) AS mentions,
       round(10000.0*sum(coalesce(m.mentions,0))/nullif(sum(d.tokens),0),2) AS per_10000_words
FROM document d LEFT JOIN document_mention m ON m.document_id=d.id AND m.concept_id='deferral'
GROUP BY d.year,d.source ORDER BY d.year,d.source;

-- Independent essays supporting this pair and number of distinct windows per essay.
SELECT d.title,d.date_text,pd.windows,d.url
FROM pair x JOIN pair_document pd ON x.id=pd.pair_id JOIN document d ON d.id=pd.document_id
WHERE x.a='deferral' AND x.b='originary-scene'
ORDER BY pd.windows DESC,d.year,d.slug LIMIT 10;

-- Exact spans of both matched concepts in the first supporting window per post.
WITH supporting AS (
    SELECT x.a,x.b,pd.document_id,pd.first_window FROM pair x
    JOIN pair_document pd ON x.id=pd.pair_id WHERE x.a='deferral' AND x.b='originary-scene'
), ranked AS (
    SELECT o.*,row_number() OVER (
        PARTITION BY o.document_id,o.window_no,o.concept_id ORDER BY o.first_token
    ) AS place
    FROM supporting s JOIN occurrence o ON o.document_id=s.document_id AND o.window_no=s.first_window
    WHERE o.concept_id IN (s.a,s.b)
)
SELECT p.title,p.date_text,r.window_no,r.concept_id,r.start_cp,r.end_cp,p.url,
       CASE WHEN r.first_paragraph=r.last_paragraph
            THEN substr(p.body,r.start_cp-p.start_cp+1,r.end_cp-r.start_cp)
            ELSE '[spans paragraphs]' END AS matched_text
FROM ranked r JOIN passage p ON p.id=r.first_paragraph
WHERE r.place=1 ORDER BY p.year,p.slug,r.window_no,r.concept_id LIMIT 10;
