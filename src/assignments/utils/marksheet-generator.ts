import { stringify } from 'csv-stringify/sync';

interface MarkRecord {
    name: string;
    roll: string;
    score: number;
    remarks: string;
}

export const generateMarksheetCsv = (records: MarkRecord[]): string => {
    return stringify(records, {
        header: true,
        columns: {
            name: 'Name',
            roll: 'Roll No',
            score: 'Score',
            remarks: 'Remarks',
        },
    });
};
