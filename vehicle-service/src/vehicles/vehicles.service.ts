import {
    BadRequestException,
    Injectable,
    NotFoundException,
    ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from './vehicle.entity';

@Injectable()
export class VehiclesService {
    constructor(
        @InjectRepository(Vehicle) private vehicleRepo: Repository<Vehicle>,
    ) {}

    private async assertUserExists(userId?: number | null): Promise<void> {
        if (userId === undefined || userId === null) return;
        const base = process.env.USER_SERVICE_URL || 'http://localhost:4000';
        let res: Response;
        try {
            res = await fetch(`${base}/users/${userId}`);
        } catch {
            throw new ServiceUnavailableException('User service is unavailable');
        }
        if (res.status === 404) {
            throw new BadRequestException(`User ${userId} does not exist`);
        }
        if (!res.ok) {
            throw new ServiceUnavailableException('Could not verify user');
        }
    }

    async findAll(): Promise<Vehicle[]> {
        return this.vehicleRepo.find();
    }

    async findByUser(userId: number): Promise<Vehicle[]> {
        return this.vehicleRepo.find({ where: { user_id: userId } });
    }

    async findOne(id: number): Promise<Vehicle> {
        const vehicle = await this.vehicleRepo.findOne({ where: { id } });
        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }
        return vehicle;
    }

    async create(data: Partial<Vehicle>): Promise<Vehicle> {
        await this.assertUserExists(data.user_id);
        return this.vehicleRepo.save(data);
    }

    async update(id: number, data: Partial<Vehicle>): Promise<Vehicle> {
        await this.assertUserExists(data.user_id);
        await this.vehicleRepo.update(id, data);
        return this.findOne(id);
    }

    async delete(id: number): Promise<void> {
        await this.vehicleRepo.delete(id);
    }

    async createBlankForUser(userId: number): Promise<Vehicle> {
        const blank = this.vehicleRepo.create({
            user_id: userId,
            make: 'Unknown',
            model: 'Unknown',
            year: 0,
        });
        return this.vehicleRepo.save(blank);
    }
}