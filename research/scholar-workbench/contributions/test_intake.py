import base64
import copy
import gzip
import json
import tempfile
import unittest
from pathlib import Path

from intake import EXPORT_KIND, build, sha, write_new


def raw(obj):
    return json.dumps(obj,ensure_ascii=False).encode()


def bundle(obj):
    payload=base64.b64encode(gzip.compress(raw(obj)))
    return b'<script id="payload" type="application/octet-stream">'+payload+b'</script>'


class IntakeTest(unittest.TestCase):
    def setUp(self):
        # Includes a non-BMP glyph before the evidence to expose UTF-16 offset mistakes.
        self.edition={"mapDate":"2026-12-08","mappedTexts":1,"extensionTexts":1}
        self.desk={"schema":1,"mapDate":"2026-12-08","mappedCount":1,"supplement":1,"texts":{},"paragraphs":{},"evidence":{}}
        self.r={"kind":EXPORT_KIND,"schemaVersion":1,"id":"reading-example","title":"Two texts","notes":"My hypothesis.",
                "exportedAt":"2026-12-09T17:00:00Z","edition":self.edition,"pins":[],"compare":["s-old","s-new"]}
        self.base=[]
        self.delta={"added":[],"changed":[],"missingFromExport":[]}
        for slug in ("old", "new"):
            body="Title 📚\n\nFirst wording. Look at "+slug+"."
            quote="Look at "+slug+"."
            para=body.split("\n\n")[1]
            h=sha(body.encode())
            sid="s-"+slug
            start,end=body.index(quote),len(body)
            row={"title":slug,"slug":slug,"source":"substack","date":"Dec 2026","content":body,"sha256":h}
            (self.base if slug=="old" else self.delta["added"]).append(row)
            t={"title":slug,"author":"Dennis Bouvard Substack","source":"substack","date":"Dec 2026",
               "bodyHash":h,"contentHash":h[:16],"supplement":slug=="new"}
            self.desk["texts"][slug]=t
            self.desk["paragraphs"][slug+"#p-2"]=para
            self.desk["evidence"][sid]={"id":sid,"slug":slug,"paragraph":2,"quote":quote,"start":para.index(quote),"end":len(para),
                                         "bodyStart":start,"bodyEnd":end}
            self.r["pins"].append({"sourceId":sid,"slug":slug,"title":slug,"author":t["author"],"date":t["date"],"source":t["source"],
                                   "paragraph":2,"quotation":quote,"bodySha256":h,"start":start,"end":end,
                                   "url":"https://center.study/post/"+slug+"#p-2","caption":"a reading","annotation":"Reader’s note.","pinnedAt":"2026-12-09T16:00:00Z"})

    def run_build(self, r=None, scholar="Reader One", parent=None):
        return build(raw(r or self.r),bundle(self.desk),raw(self.base),raw(self.delta),scholar,parent)

    def test_valid_and_reading_content(self):
        pkg=self.run_build()
        self.assertEqual(pkg["version"],1)
        self.assertEqual(len(pkg["citations"]),2)
        self.assertEqual(pkg["reading"]["notes"],"My hypothesis.")
        self.assertNotIn("annotation",pkg["citations"][0])
        a=copy.deepcopy(self.r);a["notes"]="An opposing reading."
        other=self.run_build(a,"Reader Two")
        self.assertEqual(pkg["citations"],other["citations"])
        self.assertNotEqual(pkg["packetId"],other["packetId"])

    def test_pin_tampering(self):
        for field,bad in {"sourceId":"absent","slug":"another","paragraph":1,"quotation":"Altered",
                          "bodySha256":"0"*64,"start":False,"end":1,"author":"Impostor","url":"https://example.org"}.items():
            with self.subTest(field=field):
                wrong=copy.deepcopy(self.r);wrong["pins"][0][field]=bad
                with self.assertRaises(ValueError):self.run_build(wrong)

    def test_empty_and_absent_comparison(self):
        for key,bad in [("pins",[]),("compare",["absent",""])]:
            wrong=copy.deepcopy(self.r);wrong[key]=bad
            with self.assertRaises(ValueError):self.run_build(wrong)

    def test_stale_delta_or_raw_body(self):
        self.delta["missingFromExport"].append("old")
        with self.assertRaisesRegex(ValueError,"removed or changed"):self.run_build()
        self.delta["missingFromExport"].clear()
        self.delta["added"][0]["sha256"]="f"*64
        with self.assertRaisesRegex(ValueError,"delta hash"):self.run_build()
        self.delta["added"][0]["sha256"]=self.desk["texts"]["new"]["bodyHash"]
        self.base[0]["content"] += "A later edition."
        with self.assertRaisesRegex(ValueError,"Stale source"):self.run_build()

    def test_exact_paragraph_context(self):
        self.desk["paragraphs"]["old#p-2"]="Wrong containing paragraph."
        with self.assertRaisesRegex(ValueError,"Paragraph mismatch"):self.run_build()

    def test_no_clobber_and_parent(self):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/"one.json";old=self.run_build();write_new(out,old)
            with self.assertRaises(FileExistsError):write_new(out,old)
            self.assertEqual(len(list(Path(d).iterdir())),1)
            self.assertEqual(json.loads(out.read_text()),old)
            newer=self.run_build(parent=out)
            self.assertEqual((newer["version"],newer["supersedes"]),(2,old["packetId"]))
            with self.assertRaisesRegex(ValueError,"same named contributor"):self.run_build(scholar="Reader Two",parent=out)
            old["reading"]["notes"]="Edited outside intake";out.write_bytes(raw(old))
            with self.assertRaisesRegex(ValueError,"invalid ID"):self.run_build(parent=out)


if __name__=="__main__":
    unittest.main()
