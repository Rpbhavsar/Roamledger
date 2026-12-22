import {
  addTripMember,
  createTrip,
  deleteTrip,
  getTrip,
  listTrips,
  removeTripMember,
  updateTrip,
} from '../services/tripService.js';

export async function list(req, res, next) {
  try {
    const trips = await listTrips(req.authUserId);
    res.status(200).json({ trips });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const trip = await getTrip(req.params.id, req.authUserId);
    res.status(200).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const trip = await createTrip(req.authUserId, req.body);
    res.status(201).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const trip = await updateTrip(req.params.id, req.authUserId, req.body);
    res.status(200).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteTrip(req.params.id, req.authUserId);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function addMember(req, res, next) {
  try {
    const trip = await addTripMember(
      req.params.id,
      req.authUserId,
      req.body.userId,
    );
    res.status(200).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req, res, next) {
  try {
    const trip = await removeTripMember(
      req.params.id,
      req.authUserId,
      req.params.userId,
    );
    res.status(200).json({ trip });
  } catch (error) {
    next(error);
  }
}
