import { useState, useCallback, useRef } from 'react';
import { FormattedMessage } from 'react-intl';
import { Program } from '../../../Types/Results';
import { ColumnId } from './benefitsCodeUtils';
import BenefitDragCard from './BenefitDragCard';

export type BoardColumnId = 'eligible' | 'applied' | 'receiving' | 'rejected';

type ColumnSectionData = { id: ColumnId; programs: Program[] };

type BenefitsColumnProps = {
  boardColumnId: BoardColumnId;
  /** One section for most columns; Rejected has two (Reapply, Ineligible), each its own drop target. */
  sections: ColumnSectionData[];
  onDrop: (programId: number, toColumn: ColumnId) => void;
  onSelectProgram: (program: Program) => void;
};

const COLUMN_LABELS: Record<BoardColumnId, { id: string; defaultMessage: string }> = {
  eligible: { id: 'benefitsManager.column.eligible', defaultMessage: 'Eligible' },
  applied: { id: 'benefitsManager.column.applied', defaultMessage: 'Applied' },
  receiving: { id: 'benefitsManager.column.receiving', defaultMessage: 'Receiving' },
  rejected: { id: 'benefitsManager.column.rejected', defaultMessage: 'Rejected' },
};

const SECTION_LABELS: Partial<Record<ColumnId, { id: string; defaultMessage: string }>> = {
  reapply: { id: 'benefitsManager.column.reapply', defaultMessage: 'Reapply' },
  ineligible: { id: 'benefitsManager.column.ineligible', defaultMessage: 'Ineligible' },
};

const COLUMN_COLORS: Record<BoardColumnId, string> = {
  eligible: '#2196f3',
  applied: '#ff9800',
  receiving: '#4caf50',
  rejected: '#7e57c2',
};

type ColumnSectionProps = {
  section: ColumnSectionData;
  showHeading: boolean;
  onDrop: (programId: number, toColumn: ColumnId) => void;
  onSelectProgram: (program: Program) => void;
};

const ColumnSection = ({ section, showHeading, onDrop, onSelectProgram }: ColumnSectionProps) => {
  const [dragOver, setDragOver] = useState(false);
  // Counts enter/leave pairs so hovering over a card inside the section doesn't flicker the highlight.
  const dragCounter = useRef(0);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    if (dragCounter.current === 1) setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      dragCounter.current = 0;
      const programId = Number(e.dataTransfer.getData('text/plain'));
      if (!isNaN(programId)) {
        onDrop(programId, section.id);
      }
    },
    [onDrop, section.id],
  );

  const sectionLabel = SECTION_LABELS[section.id];

  return (
    <div
      className={`benefits-column-section ${showHeading ? 'benefits-column-section-sub' : ''} ${
        dragOver ? 'benefits-column-drag-over' : ''
      }`}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {showHeading && sectionLabel !== undefined && (
        <div className="benefits-column-subheader">
          <FormattedMessage id={sectionLabel.id} defaultMessage={sectionLabel.defaultMessage} />
          <span className="benefits-column-subcount">{section.programs.length}</span>
        </div>
      )}
      <div className="benefits-column-body">
        {section.programs.map((program) => (
          <BenefitDragCard key={program.program_id} program={program} onSelect={onSelectProgram} />
        ))}
        {section.programs.length === 0 && (
          <div className="benefits-column-empty">
            <FormattedMessage id="benefitsManager.column.empty" defaultMessage="Drag benefits here" />
          </div>
        )}
      </div>
    </div>
  );
};

const BenefitsColumn = ({ boardColumnId, sections, onDrop, onSelectProgram }: BenefitsColumnProps) => {
  const label = COLUMN_LABELS[boardColumnId];
  const color = COLUMN_COLORS[boardColumnId];
  const count = sections.reduce((total, section) => total + section.programs.length, 0);

  return (
    <div className="benefits-column">
      <div className="benefits-column-header" style={{ backgroundColor: color }}>
        <span className="benefits-column-title">
          <FormattedMessage id={label.id} defaultMessage={label.defaultMessage} />
        </span>
        <span className="benefits-column-count">{count}</span>
      </div>
      {sections.map((section) => (
        <ColumnSection
          key={section.id}
          section={section}
          showHeading={sections.length > 1}
          onDrop={onDrop}
          onSelectProgram={onSelectProgram}
        />
      ))}
    </div>
  );
};

export default BenefitsColumn;
