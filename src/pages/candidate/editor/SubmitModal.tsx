import React, { useCallback, useState, useEffect } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from '../../../components/ui/DataTable';
import { projectService } from '../../../services/projectService';
import type { ExecutionResult } from '../../../types';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getApiErrorMessage } from '../../../utils/apiError';

interface SubmitModalProps {
  onClose: () => void;
  projectId: string;
}

export const SubmitModal: React.FC<SubmitModalProps> = ({
  onClose,
  projectId,
}) => {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [revoked, setRevoked] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const submit = useCallback(async () => {
    setLoading(true);
    setResult(null);
    setRevoked(false);
    setSubmissionError(null);
    try {
      const response = await projectService.submitProject(projectId);
      setResult(response);
    } catch (error: unknown) {
      const message = getApiErrorMessage(
        error,
        'The test run could not be completed. Please retry.',
      );
      if (message.toLowerCase().includes('revoked')) {
        setRevoked(true);
      } else {
        setSubmissionError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    // Deferring the request prevents React Strict Mode's development-only
    // effect replay from starting two submissions.
    const submitTimer = window.setTimeout(() => {
      void submit();
    }, 0);
    return () => {
      window.clearTimeout(submitTimer);
    };
  }, [submit]);

  const allPassed = !!(result && result.passedTests === result.totalTests && result.totalTests > 0);
  const resultFilters: DataTableFilter<ExecutionResult['results'][number]>[] = [
    {
      id: 'status',
      label: 'Test status',
      allLabel: 'All test statuses',
      accessor: test => test.passed ? 'passed' : 'failed',
      options: [
        { value: 'passed', label: 'Passed' },
        { value: 'failed', label: 'Failed' },
      ],
    },
  ];
  const resultColumns: DataTableColumn<ExecutionResult['results'][number]>[] = [
    {
      id: 'status',
      header: 'Test status',
      accessor: test => test.passed ? 'Passed' : 'Failed',
      sortable: true,
      width: '16%',
      cell: test => test.passed
        ? <span className="submit-test-status submit-test-status--passed"><CheckCircle size={18} /> Passed</span>
        : <span className="submit-test-status submit-test-status--failed"><XCircle size={18} /> Failed</span>,
    },
    {
      id: 'testCase',
      header: 'Test case',
      accessor: test => `${test.testName} ${test.message || ''}`,
      sortable: true,
      mobilePrimary: true,
      width: '64%',
      cell: test => (
        <span className="submit-test-result">
          <strong>{test.testName}</strong>
          {!test.passed && <small>{test.message}</small>}
        </span>
      ),
    },
    {
      id: 'time',
      header: 'Time',
      accessor: test => test.executionTimeMs,
      sortable: true,
      align: 'end',
      width: '20%',
      cell: test => <span className="submit-test-time">{test.executionTimeMs}ms</span>,
    },
  ];
  const closeLocked = loading;

  return (
    <Modal
      isOpen
      onClose={closeLocked ? () => undefined : onClose}
      title={result ? 'Test Results' : 'Running Test Cases'}
      hideCloseButton={closeLocked}
    >
      <div className="p-4">
        {revoked ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <XCircle size={64} className="text-red-500 mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Access Revoked</h3>
            <p className="text-gray-600 mb-6 text-lg">
              Your access has been revoked. Contact the interview administrator for help.
            </p>
            <Button onClick={onClose} className="w-full max-w-xs">Close</Button>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2
              size={48}
              className="animate-spin mb-4"
              style={{ color: 'var(--workspace-primary, #f97316)' }}
            />
            <h3 className="text-lg font-medium">Running Tests...</h3>
            <p className="text-gray-500 text-sm mt-2">This may take a minute depending on the test suite.</p>
          </div>
        ) : submissionError ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <XCircle size={64} className="text-red-500 mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              Test run failed
            </h3>
            <p className="text-gray-600 mb-2 text-base">{submissionError}</p>
            <p className="text-gray-500 mb-6 text-sm">
              Your workspace and screen sharing are still active. Retry the
              test run, or return to the workspace.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="secondary" onClick={onClose}>
                Return to Workspace
              </Button>
              <Button variant="primary" onClick={() => void submit()}>
                Retry Tests
              </Button>
            </div>
          </div>
        ) : result ? (
          <div>
            <div className={`p-4 rounded-lg mb-6 flex items-center justify-between ${allPassed ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <div>
                <h3 className={`text-lg font-bold ${allPassed ? 'text-green-800' : 'text-red-800'}`}>
                  {allPassed ? 'All Tests Passed! 🎉' : 'Some Tests Failed'}
                </h3>
                <p className={`text-sm ${allPassed ? 'text-green-600' : 'text-red-600'}`}>
                  {result.passedTests} / {result.totalTests} tests passed
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-600">Execution Time</p>
                <p className="text-lg font-mono text-gray-800">{result.executionTimeMs}ms</p>
              </div>
            </div>

            <DataTable
              ariaLabel="Test execution results"
              className="data-table--test-results"
              columns={resultColumns}
              data={result.results}
              getRowId={test => test.testId}
              searchPlaceholder="Search test results"
              filters={resultFilters}
              showPagination={false}
              defaultSort={{ columnId: 'testCase' }}
              emptyState={{
                title: 'No test results',
                description: 'The assessment did not return any test case results.',
              }}
            />

            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={onClose}
              >
                Return to Workspace
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
};
