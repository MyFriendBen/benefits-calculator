import { Program } from '../../../Types/Results';
import { ColumnId } from './benefitsCodeUtils';
import { ColumnMap } from './useBenefitsBoard';
import BenefitsColumn, { BoardColumnId } from './BenefitsColumn';

type BenefitsBoardProps = {
  columns: ColumnMap;
  moveProgram: (programId: number, toColumn: ColumnId) => void;
  onSelectProgram: (program: Program) => void;
};

// The Rejected column is one box with two drop sections.
const BOARD_COLUMNS: { id: BoardColumnId; sections: ColumnId[] }[] = [
  { id: 'eligible', sections: ['eligible'] },
  { id: 'applied', sections: ['applied'] },
  { id: 'receiving', sections: ['receiving'] },
  { id: 'rejected', sections: ['reapply', 'ineligible'] },
];

const BenefitsBoard = ({ columns, moveProgram, onSelectProgram }: BenefitsBoardProps) => {
  return (
    <div className="benefits-board">
      {BOARD_COLUMNS.map(({ id, sections }) => (
        <BenefitsColumn
          key={id}
          boardColumnId={id}
          sections={sections.map((sectionId) => ({ id: sectionId, programs: columns[sectionId] }))}
          onDrop={moveProgram}
          onSelectProgram={onSelectProgram}
        />
      ))}
    </div>
  );
};

export default BenefitsBoard;
