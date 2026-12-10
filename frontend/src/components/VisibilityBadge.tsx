const VisibilityBadge = ({ isPublic }: { isPublic: boolean }) =>
  isPublic ? (
    <span className='badge badge-success'>Public</span>
  ) : (
    <span className='badge badge-ghost'>Private</span>
  );

export default VisibilityBadge;
