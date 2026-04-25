import { parse } from "csv-parse";
import { Readable } from "stream";

export interface CSVRow {
  name: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  date: string;
  email?: string;
  walletAddress?: string;
}

export interface ParsedCSV {
  rows: CSVRow[];
  errors: string[];
  total: number;
}

const REQUIRED_COLUMNS = ["name", "enrollmentno", "course", "grade", "date"];

const normalizeHeader = (header: string): string =>
  header.toLowerCase().replace(/[\s_-]/g, "");

const headerMap: Record<string, keyof CSVRow> = {
  name: "name",
  studentname: "name",
  fullname: "name",
  enrollmentno: "enrollmentNo",
  enrollmentnumber: "enrollmentNo",
  enrollment: "enrollmentNo",
  rollno: "enrollmentNo",
  rollnumber: "enrollmentNo",
  course: "course",
  coursename: "course",
  program: "course",
  degree: "course",
  grade: "grade",
  cgpa: "grade",
  marks: "grade",
  result: "grade",
  date: "date",
  issuedate: "date",
  dateofissue: "date",
  completiondate: "date",
  email: "email",
  emailaddress: "email",
  wallet: "walletAddress",
  walletaddress: "walletAddress",
  address: "walletAddress",
};

export async function parseCSV(buffer: Buffer): Promise<ParsedCSV> {
  return new Promise((resolve) => {
    const rows: CSVRow[] = [];
    const errors: string[] = [];
    let headers: string[] = [];
    let mappedHeaders: (keyof CSVRow | null)[] = [];
    let rowIndex = 0;

    const stream = Readable.from(buffer.toString("utf8"));

    const parser = parse({
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    parser.on("readable", () => {
      let record;
      while ((record = parser.read()) !== null) {
        rowIndex++;

        if (rowIndex === 1) {
          // Process headers
          headers = record as string[];
          mappedHeaders = headers.map((h: string) => {
            const normalized = normalizeHeader(h);
            return headerMap[normalized] || null;
          });

          // Check required columns
          const mappedRequired = REQUIRED_COLUMNS.filter((req) =>
            mappedHeaders.includes(req as keyof CSVRow)
          );
          if (mappedRequired.length < REQUIRED_COLUMNS.length) {
            const missing = REQUIRED_COLUMNS.filter(
              (req) => !mappedHeaders.includes(req as keyof CSVRow)
            );
            errors.push(`Missing required columns: ${missing.join(", ")}`);
          }
          continue;
        }

        // Process data row
        const row: Partial<CSVRow> = {};
        let hasError = false;

        mappedHeaders.forEach((mappedKey, index) => {
          if (mappedKey && record[index] !== undefined) {
            row[mappedKey] = record[index].trim();
          }
        });

        // Validate required fields
        if (!row.name) {
          errors.push(`Row ${rowIndex}: Missing student name`);
          hasError = true;
        }
        if (!row.enrollmentNo) {
          errors.push(`Row ${rowIndex}: Missing enrollment number`);
          hasError = true;
        }
        if (!row.course) {
          errors.push(`Row ${rowIndex}: Missing course`);
          hasError = true;
        }
        if (!row.grade) {
          errors.push(`Row ${rowIndex}: Missing grade`);
          hasError = true;
        }
        if (!row.date) {
          errors.push(`Row ${rowIndex}: Missing date`);
          hasError = true;
        }

        if (!hasError) {
          rows.push(row as CSVRow);
        }
      }
    });

    parser.on("end", () => {
      resolve({ rows, errors, total: rows.length });
    });

    parser.on("error", (err) => {
      errors.push(`CSV parse error: ${err.message}`);
      resolve({ rows, errors, total: rows.length });
    });

    stream.pipe(parser);
  });
}

export function generateSampleCSV(): string {
  const headers = "Name,EnrollmentNo,Course,Grade,Date,Email";
  const rows = [
    "John Smith,CS2024001,Bachelor of Computer Science,A+,2024-05-15,john.smith@student.edu",
    "Sarah Johnson,CS2024002,Bachelor of Computer Science,A,2024-05-15,sarah.j@student.edu",
    "Michael Chen,CS2024003,Master of Data Science,A+,2024-05-15,m.chen@student.edu",
    "Emily Davis,CS2024004,Bachelor of AI & ML,B+,2024-05-15,emily.d@student.edu",
    "Robert Wilson,CS2024005,Bachelor of Computer Science,A,2024-05-15,r.wilson@student.edu",
  ];
  return [headers, ...rows].join("\n");
}
